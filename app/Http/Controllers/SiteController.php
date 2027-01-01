<?php

namespace App\Http\Controllers;

use App\Code\Services\Plan;
use App\Code\Services\Pricing;
use App\Code\Services\Visibility;
use Illuminate\Http\Response;

// The site's pages: the React app's one page, the tool pages written for search engines and
// the sitemap. Their SEO tags and schema.org data are made here.
class SiteController extends Controller
{
    // Every address of the app is the same page; only its head differs.
    public function app(string $path = ''): Response
    {
        $path = strtolower(trim($path, '/'));
        $page = config("seo.pages.$path");
        $found = $page !== null;
        // A module that is switched off still opens the app, which says so, but is nobody's search result.
        $off = in_array($path, Visibility::registry()['modules'], true) && !Visibility::module($path);
        $name = config('seo.name');

        $meta = [
            'title' => $found ? ($page['title'] ?? $name) . " | $name" : "Page not found | $name",
            'description' => $page['description'] ?? config('seo.description'),
            'canonical' => $found ? $this->url($page['canonical'] ?? $path) : null,
            'index' => $found && !$off && ($page['index'] ?? false),
            // The board's tags are taken over by the app (react-helmet-async).
            'managed' => in_array($path, Visibility::registry()['modules'], true),
        ];

        $schema = [];
        if ($found && $meta['index']) {
            $schema = [$this->organization(), $this->website(), $this->breadcrumbs([[$name, ''], [$page['title'], $path]])];
        }

        return response()->view('app', [
            'meta' => $meta,
            'schema' => $schema,
            'heading' => $found ? ($page['title'] ?? $name) : 'Page not found',
        ], $found ? 200 : 404);
    }

    // The landing page, in the language asked for with ?lang= (English without it). Its texts,
    // icons and prices come from resources/seo/landing.json (scripts/seo-data.mjs).
    public function landing(): Response
    {
        $view = $this->translated('');
        $t = $view['t'];
        $name = config('seo.name');
        $meta = $this->meta("$name: " . $t('app.slogan'), $t('about.lead'), $view);

        return response()->view('landing', $view + [
            'meta' => $meta,
            'schema' => [$this->organization(), $this->website(), $this->webApp($name, $meta['description'], $meta['canonical']), [
                '@type' => 'ItemList',
                'name' => 'Classroom tools',
                'itemListElement' => $this->allTools()->values()->map(fn (array $tool, int $i) => [
                    '@type' => 'ListItem', 'position' => $i + 1, 'name' => $tool['name'], 'url' => $this->url('tools/' . $tool['slug']),
                ])->all(),
            ]],
            'limits' => Plan::active(),
            // Today's prices (UTC here; the page asks again with the visitor's own day).
            'pricing' => Pricing::shown(),
        ]);
    }

    // /tools, or one tool's page, in the language asked for.
    public function tools(?string $slug = null): Response
    {
        $view = $this->translated($slug === null ? 'tools' : "tools/$slug");
        ['t' => $t, 'address' => $address] = $view;
        // The same tools and addresses in every language; only the words differ.
        $groups = $this->groups()->map(fn (array $group) => [
            'id' => $group['id'],
            'name' => $t("about.section.{$group['id']}"),
            'tools' => array_map(fn (array $tool) => [
                'name' => $t($tool['window'] ? "tool.{$tool['id']}" : ($tool['id'] === 'traffic' ? 'dock.trafficLight' : "dock.{$tool['id']}")),
                'description' => $t("about.mod.{$tool['id']}"),
            ] + $tool, $group['tools']),
        ]);
        // How each tool and group is drawn: its icon, and its group's colour (resources/seo/landing.json).
        $looks = [];
        foreach ($view['data']['sections'] as $section) {
            $looks["group:{$section['id']}"] = ['icon' => $section['icon'], 'hue' => $section['hue']];
            foreach ($section['items'] as $item) {
                $looks[$item['id']] = ['icon' => $item['icon'], 'hue' => $section['hue']];
            }
        }
        $view += ['looks' => $looks, 'i' => $view['data']['icons']];
        $name = config('seo.name');
        $crumbs = [[$name, ''], [$t('seo.tools'), 'tools']];

        if ($slug === null) {
            $meta = $this->meta("{$t('seo.toolsTitle')} | $name", $t('seo.toolsDescription'), $view);

            return response()->view('seo.tools', $view + [
                'meta' => $meta,
                'schema' => [$this->organization(), $this->website(), $this->breadcrumbs($crumbs)],
                'groups' => $groups,
            ]);
        }

        $group = $groups->first(fn (array $group) => collect($group['tools'])->contains('slug', $slug));
        abort_unless($group !== null, 404);
        $tool = collect($group['tools'])->firstWhere('slug', $slug);
        $meta = $this->meta(
            $t('seo.toolTitle', ['name' => $tool['name']]) . " | $name",
            $t('seo.toolDescription', ['description' => $tool['description']]),
            $view,
        );

        return response()->view('seo.tool', $view + [
            'meta' => $meta,
            'schema' => [
                $this->organization(),
                $this->website(),
                $this->webApp($tool['name'], $tool['description'], $meta['canonical']),
                $this->breadcrumbs([...$crumbs, [$tool['name'], "tools/$slug"]]),
            ],
            'tool' => $tool,
            'open' => ($home = '/' . (Visibility::registry()['tools'][$tool['id']] ?? 'board')) . ($tool['window'] ? "?tool={$tool['id']}" : ''),
            'related' => collect($group['tools'])->where('slug', '!=', $slug)->values(),
            'group' => $group,
        ]);
    }

    // What a page written in every language needs: its texts, and its address in each.
    private function translated(string $path): array
    {
        $data = json_decode((string) file_get_contents(resource_path('seo/landing.json')), true, flags: JSON_THROW_ON_ERROR);
        $asked = request()->query('lang');
        $lang = is_string($asked) && isset($data['languages'][$asked]) ? $asked : 'en';
        $page = $data['languages'][$lang];
        $address = fn (string $code) => $this->url($path) . ($code === 'en' ? '' : "?lang=$code");

        return [
            'data' => $data,
            'page' => $page,
            'lang' => $lang,
            // Added to links between these pages, so the language stays.
            'query' => $lang === 'en' ? '' : "?lang=$lang",
            't' => fn (string $key, array $vars = []) => strtr($page['texts'][$key] ?? $key, collect($vars)->mapWithKeys(fn ($value, $name) => ['{' . $name . '}' => $value])->all()),
            'address' => $address,
            'alternates' => collect($data['languages'])->keys()->mapWithKeys(fn (string $code) => [$code => $address($code)])->all(),
        ];
    }

    private function meta(string $title, string $description, array $view): array
    {
        return ['title' => $title, 'description' => $description, 'canonical' => $view['address']($view['lang']), 'index' => true, 'locale' => $view['lang']];
    }

    public function sitemap(): Response
    {
        $paths = collect(config('seo.pages'))
            ->filter(fn (array $page, string $path) => $page['index'] && (Visibility::shown()['modules'][$path] ?? true) && ($page['canonical'] ?? $path) === $path)
            ->keys()
            // delete-account and api-docs are pages of their own (routes/web.php), not the app's addresses.
            ->push('', 'tools', 'delete-account', 'api-docs')
            ->merge($this->allTools()->map(fn (array $tool) => 'tools/' . $tool['slug']));
        // The landing page and the tool pages have one address per language; each of them is
        // listed, with all of its alternates (the same set as the page's hreflang tags).
        $languages = array_keys(json_decode((string) file_get_contents(resource_path('seo/landing.json')), true, flags: JSON_THROW_ON_ERROR)['languages']);
        $urls = $paths->flatMap(function (string $path) use ($languages) {
            if ($path !== '' && $path !== 'tools' && !str_starts_with($path, 'tools/')) {
                return ['  <url><loc>' . e($this->url($path)) . '</loc></url>'];
            }
            $addresses = collect($languages)->mapWithKeys(fn (string $code) => [$code => $this->url($path) . ($code === 'en' ? '' : "?lang=$code")]);
            $links = $addresses->map(fn (string $address, string $code) => '<xhtml:link rel="alternate" hreflang="' . $code . '" href="' . e($address) . '"/>')->implode('')
                . '<xhtml:link rel="alternate" hreflang="x-default" href="' . e($addresses['en']) . '"/>';

            return $addresses->values()->map(fn (string $address) => '  <url><loc>' . e($address) . "</loc>$links</url>");
        })->implode("
");
        $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "
"
            . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' . "
$urls
</urlset>
";

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }

    private function allTools(): \Illuminate\Support\Collection
    {
        return $this->groups()->flatMap(fn (array $group) => $group['tools']);
    }

    private function groups(): \Illuminate\Support\Collection
    {
        // Tools the admin has switched off have no page while they are off.
        return collect(json_decode((string) file_get_contents(resource_path('seo/tools.json')), true, flags: JSON_THROW_ON_ERROR))
            ->map(fn (array $group) => ['tools' => array_values(array_filter($group['tools'], fn (array $tool) => Visibility::tool($tool['id'])))] + $group)
            ->filter(fn (array $group) => $group['tools'] !== [])->values();
    }

    private function url(string $path): string
    {
        return config('seo.url') . '/' . $path;
    }

    private function organization(): array
    {
        return [
            '@type' => 'Organization',
            '@id' => $this->url('#organization'),
            'name' => config('seo.name'),
            'url' => $this->url(''),
            'logo' => $this->url('pwa-512x512.png'),
        ];
    }

    private function website(): array
    {
        return [
            '@type' => 'WebSite',
            '@id' => $this->url('#website'),
            'name' => config('seo.name'),
            'url' => $this->url(''),
            'publisher' => ['@id' => $this->url('#organization')],
        ];
    }

    private function webApp(string $name, string $description, string $url): array
    {
        return [
            '@type' => 'WebApplication',
            'name' => $name,
            'description' => $description,
            'url' => $url,
            'applicationCategory' => 'EducationalApplication',
            'operatingSystem' => 'Any',
            'browserRequirements' => 'Requires JavaScript',
            'isAccessibleForFree' => true,
            'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'USD'],
            'audience' => ['@type' => 'EducationalAudience', 'educationalRole' => 'teacher'],
            'publisher' => ['@id' => $this->url('#organization')],
        ];
    }

    private function breadcrumbs(array $items): array
    {
        return [
            '@type' => 'BreadcrumbList',
            'itemListElement' => collect($items)->map(fn (array $item, int $i) => [
                '@type' => 'ListItem', 'position' => $i + 1, 'name' => $item[0], 'item' => $this->url($item[1]),
            ])->all(),
        ];
    }
}
