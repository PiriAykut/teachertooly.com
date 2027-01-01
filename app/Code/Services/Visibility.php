<?php

namespace App\Code\Services;

use App\Models\auth\Users;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

// Which modules (Board, Lab, Studio) and tools the admin has switched on. A module that is off
// hides its tools without touching their own switches. The app is told (the page's meta tag and
// /api/plans/visibility) and the server checks again wherever it takes part itself.
class Visibility
{
    private const CACHE = 'tool-visibility';

    // Keys the older tools share under another name than their own (useShare("tool:…") in resources/js).
    private const SHARED_AS = [
        'spin' => 'randomnames', 'list' => 'randomnames', 'groups' => 'groupmaker', 'seating' => 'classroom', 'noise' => 'volumemeter',
        'break' => 'brainbreak', 'breathe' => 'brainbreak', 'move' => 'brainbreak', 'clock' => 'classclock', 'day' => 'dayboard',
        'dice' => 'dicecoin', 'coin' => 'dicecoin', 'quiz' => 'categoryquiz', 'reveal' => 'picturereveal', 'puzzlepic' => 'puzzle',
        'video' => 'videoplayer', 'web' => 'webembed', 'music' => 'musicplayer', 'qr' => 'qrcode', 'spot' => 'spotlight',
    ];

    /** @return array{modules: string[], tools: array<string, string>} every module, and each tool's module */
    public static function registry(): array
    {
        static $registry = null;

        return $registry ??= json_decode((string) file_get_contents(resource_path('seo/modules.json')), true, flags: JSON_THROW_ON_ERROR);
    }

    /** What the app reads: {rev, modules: {board, lab, studio}, off: [tool ids], ai}. */
    public static function shown(): array
    {
        // A page asks about every tool there is: the cache, a table itself, is read once a request.
        $request = request()->attributes;
        $saved = $request->get(self::CACHE) ?? Cache::get(self::CACHE);
        if (!is_array($saved)) {
            try {
                $off = DB::table('tool_visibility')->where('enabled', false)->pluck('target');
                $saved = ['rev' => (int) DB::table('tool_visibility_log')->max('id'), 'off' => $off->all()];
                Cache::put(self::CACHE, $saved, 60);
            } catch (\Throwable $th) {
                // Without an answer nothing is hidden: a class is not to be shut out.
                report($th);
                $saved = ['rev' => 0, 'off' => []];
                // Not asked (and reported) again by every call while the trouble lasts.
                rescue(fn () => Cache::put(self::CACHE, $saved, 15), report: false);
            }
        }
        $request->set(self::CACHE, $saved);
        $off = $saved['off'];

        return [
            'rev' => $saved['rev'],
            'modules' => collect(self::registry()['modules'])->mapWithKeys(fn (string $id) => [$id => !in_array("module:$id", $off, true)])->all(),
            'off' => collect($off)->filter(fn (string $target) => str_starts_with($target, 'tool:'))->map(fn (string $target) => substr($target, 5))->values()->all(),
            'ai' => Assistant::ready(),
        ];
    }

    public static function module(string $id): bool
    {
        return self::shown()['modules'][$id] ?? false;
    }

    // Names the server does not know are the app's own business (a new tool, a board item).
    public static function tool(string $id): bool
    {
        $shown = self::shown();
        $module = self::registry()['tools'][$id] ?? null;

        return $module === null || ($shown['modules'][$module] && !in_array($id, $shown['off'], true));
    }

    // Whether a shared entry may still be written: "panel:quiz", "tool:quiz", "priv:quiz".
    public static function entry(string $key, mixed $value): bool
    {
        [$kind, $name] = explode(':', $key, 2) + [1 => ''];
        if ($kind === 'cmd' && $name === 'tool') {
            $tool = is_string($value) ? (json_decode($value, true)['tool'] ?? null) : null;

            return !is_string($tool) || self::tool($tool);
        }
        if ($kind === 'tool' && !isset(self::registry()['tools'][$name])) {
            $name = self::SHARED_AS[$name] ?? $name;
        }

        return !in_array($kind, ['panel', 'tool', 'priv', 'remote'], true) || self::tool($name);
    }

    /** @param string[] $targets "module:lab" or "tool:quiz" */
    public static function switch(array $targets, bool $enabled, Users $admin): void
    {
        DB::transaction(function () use ($targets, $enabled, $admin) {
            $rows = DB::table('tool_visibility')->whereIn('target', $targets)->lockForUpdate()->pluck('enabled', 'target');
            foreach (array_unique($targets) as $target) {
                $old = (bool) ($rows[$target] ?? true);
                if ($old === $enabled) {
                    continue;
                }
                DB::table('tool_visibility')->updateOrInsert(['target' => $target], ['enabled' => $enabled, 'update_date' => now()]);
                DB::table('tool_visibility_log')->insert([
                    'user_id' => $admin->id, 'email' => $admin->email, 'target' => $target,
                    'old_value' => $old, 'new_value' => $enabled, 'create_date' => now(),
                ]);
            }
        });
        Cache::forget(self::CACHE);
        request()->attributes->remove(self::CACHE);
    }

    public static function known(string $target): bool
    {
        [$kind, $id] = explode(':', $target, 2) + [1 => ''];

        return $kind === 'module' ? in_array($id, self::registry()['modules'], true) : ($kind === 'tool' && isset(self::registry()['tools'][$id]));
    }
}
