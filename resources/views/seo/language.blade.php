{{-- One address per language (?lang=, English without it): the alternates for search engines, the
     language's font, and for an address naming none, a move to the visitor's own language. --}}
@foreach ($alternates as $code => $url)
<link rel="alternate" hreflang="{{ $code }}" href="{{ $url }}">
@endforeach
<link rel="alternate" hreflang="x-default" href="{{ $alternates['en'] }}">
@if ($page['font'])
<link href="https://fonts.googleapis.com/css2?family={{ $page['font'] }}&display=swap" rel="stylesheet">
@endif
<script>
    // The language chosen in the app, or else the browser's.
    (function () {
        if (new URLSearchParams(location.search).has('lang')) return;
        var known = @json(array_keys($alternates));
        var wanted = null;
        try { wanted = localStorage.getItem('ftt-language'); } catch (e) {}
        if (!wanted) wanted = (navigator.languages || [navigator.language || '']).map(function (tag) { return tag.toLowerCase().split('-')[0]; }).filter(function (id) { return known.indexOf(id) >= 0; })[0];
        if (wanted && wanted !== 'en' && known.indexOf(wanted) >= 0) location.replace(location.pathname + '?lang=' + wanted + location.hash);
    })();
</script>
