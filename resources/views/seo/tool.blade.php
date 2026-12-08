{{-- One tool's page: what it does, a button that opens it on the board, and its group's others. --}}
<!DOCTYPE html>
<html lang="{{ $lang }}" dir="{{ $page['dir'] }}">
<head>
    @include('seo.head')
    @include('seo.language')
    @vite('resources/js/index.css')
</head>
<body>
<article class="lp tp">
    @include('seo.top', ['here' => 'tool'])
    @php $look = $looks[$tool['id']] ?? $looks["group:{$group['id']}"]; @endphp

    <header class="tp-hero" style="--hue: {{ $look['hue'] }}">
        <div class="lp-wrap tp-tool">
            <div>
                <nav class="tp-crumbs" aria-label="Breadcrumb"><a href="/{{ $query }}">{{ config('seo.name') }}</a><span aria-hidden="true">›</span><a href="/tools{{ $query }}">{{ $t('seo.tools') }}</a><span aria-hidden="true">›</span><span>{{ $tool['name'] }}</span></nav>
                <h1 class="tp-title">{{ $tool['name'] }}</h1>
                <p class="tp-lead">{{ $tool['description'] }}</p>
                <p class="tp-note">{{ $t('seo.toolText') }}</p>
                <div class="tp-actions">
                    <a class="lp-btn" href="{{ $open }}">{{ $t('seo.open', ['name' => $tool['name']]) }}{!! $i['PiArrowRightBold'] !!}</a>
                </div>
            </div>
            <span class="tp-tool-icon" aria-hidden="true">{!! $look['icon'] !!}</span>
        </div>
    </header>

    <main class="lp-wrap tp-groups">
        <section class="tp-group" style="--hue: {{ $looks["group:{$group['id']}"]['hue'] }}" aria-labelledby="tp-more">
            <div class="tp-group-head">
                <span class="lp-kit-badge" aria-hidden="true">{!! $looks["group:{$group['id']}"]['icon'] !!}</span>
                <h2 id="tp-more">{{ $t('seo.more', ['group' => $group['name']]) }}</h2>
            </div>
            <ul class="lp-kit-tools">
                @foreach ($related as $item)
                <li>
                    <a href="/tools/{{ $item['slug'] }}{{ $query }}">
                        <span aria-hidden="true">{!! $looks[$item['id']]['icon'] ?? '' !!}</span>
                        <b>{{ $item['name'] }}</b>
                        <small>{{ $item['description'] }}</small>
                    </a>
                </li>
                @endforeach
            </ul>
        </section>
    </main>

    @include('seo.bottom')
</article>
</body>
</html>
