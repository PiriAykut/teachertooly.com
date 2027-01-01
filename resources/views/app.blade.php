{{-- The React app's one page. What is inside #root is replaced when the app starts; until
     then, and for readers without scripts, it says what the page is. --}}
<!DOCTYPE html>
<html lang="en">
<head>
    @include('seo.head')
    @if (app()->isProduction() && config('seo.adsense'))
    <meta name="google-adsense-account" content="{{ config('seo.adsense') }}">
    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={{ config('seo.adsense') }}" crossorigin="anonymous"></script>
    @endif
    <style>
        .app-loading { display: flex; min-height: 100vh; align-items: center; justify-content: center; }
        .sr-until-noscript { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    </style>
    <noscript><style>.app-loading { display: none; } .sr-until-noscript { position: static; width: auto; height: auto; clip-path: none; }</style></noscript>
    @if (config('project.google_client_id'))
    @include('seo.gtm-head')
    <meta name="ftt-pro-active" content="{{ \App\Code\Services\Plan::active() ? '1' : '0' }}">
    <meta name="ftt-google-client" content="{{ config('project.google_client_id') }}">
    @endif
    @if ($closed = \App\Code\Services\Plan::notice())
    {{-- Nothing is for sale: the app shows no prices. The day is there only when it may be told. --}}
    <meta name="ftt-plans-closed" content="{{ $closed['until'] ?? '' }}">
    @endif
    {{-- Which modules and tools the admin has switched on (resources/js/modules/visibility.js). --}}
    <meta name="tt-visibility" content="{{ json_encode(\App\Code\Services\Visibility::shown()) }}">
    @viteReactRefresh
    @vite('resources/js/main.jsx')
</head>
<body>
    @include('seo.gtm-body')
    <div id="root">
        {{-- Only a quiet mark while the app loads; the words are for readers without scripts. --}}
        <div class="app-loading" aria-hidden="true"><img src="/icon.svg" alt="" width="64" height="64"></div>
        <main class="seo-page sr-until-noscript">
            <h1>{{ $heading }}</h1>
            <p>{{ $meta['description'] }}</p>
            <p><a href="/">{{ config('seo.name') }}</a> · <a href="/tools">All classroom tools</a> · <a href="/privacy">Privacy</a></p>
        </main>
    </div>
    <noscript><p class="seo-page">{{ config('seo.name') }} needs JavaScript to run the smartboard.</p></noscript>
    @if (app()->isProduction() && config('seo.analytics_script'))
    <script defer src="{{ config('seo.analytics_script') }}"></script>
    @endif
</body>
</html>
