<!DOCTYPE html>
<html lang="{{ $lang }}" dir="{{ $page['dir'] }}">
<head>
    @include('seo.head')
    @include('seo.language')
</head>
<body>
    <main class="seo-page">
        @include('seo.languages')
        <nav aria-label="Breadcrumb"><a href="/{{ $query }}">{{ config('seo.name') }}</a> › <a href="/tools{{ $query }}">{{ $t('seo.tools') }}</a> › {{ $tool['name'] }}</nav>
        <h1>{{ $tool['name'] }}</h1>
        <p>{{ $tool['description'] }}</p>
        <p>{{ $t('seo.toolText') }}</p>
        <p><a class="seo-button" href="{{ $open }}">{{ $t('seo.open', ['name' => $tool['name']]) }}</a></p>
        <h2>{{ $t('seo.more', ['group' => $group['name']]) }}</h2>
        <ul>
            @foreach ($related as $item)
                <li><a href="/tools/{{ $item['slug'] }}{{ $query }}">{{ $item['name'] }}</a>: {{ $item['description'] }}</li>
            @endforeach
        </ul>
        <p><a href="/tools{{ $query }}">{{ $t('seo.allTools') }}</a> · <a href="/about{{ $query }}">{{ $t('about.metaTitle') }}</a> · <a href="/privacy">{{ $t('privacy.link') }}</a></p>
    </main>
</body>
</html>
