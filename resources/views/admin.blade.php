{{-- The admin panel's page. Apart from the app on purpose: no board, tracking, pairing,
     adverts or Google sign-in. --}}
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>Yönetim | {{ config('seo.name') }}</title>
    <link rel="icon" href="/icon.svg" type="image/svg+xml">
    @include('seo.gtm-head')
    @viteReactRefresh
    @vite('resources/js/admin.jsx')
</head>
<body>
@include('seo.gtm-body')
    <div id="root"></div>
</body>
</html>
