<!DOCTYPE html>
<html lang="{{ $lang }}" dir="{{ $page['dir'] }}">
<head>
    @include('seo.head')
    @include('seo.language')
</head>
<body>
    <main class="seo-page">
        @include('seo.languages')
        <nav aria-label="Breadcrumb"><a href="/{{ $query }}">{{ config('seo.name') }}</a> › {{ $t('seo.tools') }}</nav>
        <h1>{{ $t('seo.toolsTitle') }}</h1>
        <p>{{ $meta['description'] }}</p>
        <p><a class="seo-button" href="/board">{{ $t('about.openBoard') }}</a></p>
        @include('seo.list')
        <p><a href="/tools{{ $query }}">{{ $t('seo.allTools') }}</a> · <a href="/about{{ $query }}">{{ $t('about.metaTitle') }}</a> · <a href="/privacy">{{ $t('privacy.link') }}</a></p>
    </main>
</body>
</html>
