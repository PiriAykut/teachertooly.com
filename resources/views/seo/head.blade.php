<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{ $meta['title'] }}</title>
<meta name="description" content="{{ $meta['description'] }}"@if ($meta['managed'] ?? false) data-rh="true"@endif>
<meta name="robots" content="{{ $meta['index'] ? 'index, follow, max-image-preview:large' : 'noindex, follow' }}">
@if ($meta['canonical'])
<link rel="canonical" href="{{ $meta['canonical'] }}"@if ($meta['managed'] ?? false) data-rh="true"@endif>
<meta property="og:url" content="{{ $meta['canonical'] }}">
@endif
<meta property="og:type" content="website">
<meta property="og:site_name" content="{{ config('seo.name') }}">
<meta property="og:locale" content="{{ $meta['locale'] ?? 'en_US' }}">
<meta property="og:title" content="{{ $meta['title'] }}">
<meta property="og:description" content="{{ $meta['description'] }}">
<meta property="og:image" content="{{ config('seo.url') . config('seo.image') }}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{{ $meta['title'] }}">
<meta name="twitter:description" content="{{ $meta['description'] }}">
<meta name="twitter:image" content="{{ config('seo.url') . config('seo.image') }}">
<meta name="application-name" content="{{ config('seo.name') }}">
<meta name="theme-color" content="#1d5fd1">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Lexend:wght@300..800&family=Andika:wght@400;700&family=Fredoka:wght@400..700&family=Caveat:wght@400..700&family=Merriweather:wght@400;700&display=swap" rel="stylesheet">
@if (config('seo.google_verification'))
<meta name="google-site-verification" content="{{ config('seo.google_verification') }}">
@endif
@if ($schema)
<script type="application/ld+json">{!! json_encode(['@context' => 'https://schema.org', '@graph' => $schema], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) !!}</script>
@endif
<style>
    .seo-page { max-width: 52rem; margin: 0 auto; padding: 2rem 1.25rem; font-family: Lexend, system-ui, sans-serif; line-height: 1.6; color: #1e293b; }
    .seo-page a { color: #1d5fd1; }
    .seo-page h1 { font-size: 1.8rem; line-height: 1.25; }
    .seo-page h2 { font-size: 1.2rem; margin-top: 2rem; }
    .seo-page li { margin: .35rem 0; }
    .seo-button { display: inline-block; padding: .7rem 1.4rem; border-radius: .75rem; background: #1d5fd1; color: #fff !important; text-decoration: none; font-weight: 600; }
</style>
