{{-- /tools: every tool, group by group, each with what it does and a page of its own. --}}
<!DOCTYPE html>
<html lang="{{ $lang }}" dir="{{ $page['dir'] }}">
<head>
    @include('seo.head')
    @include('seo.language')
    @vite('resources/js/index.css')
</head>
<body>
<article class="lp tp">
    @include('seo.top', ['here' => 'tools'])

    <header class="tp-hero">
        <div class="lp-wrap">
            <nav class="tp-crumbs" aria-label="Breadcrumb"><a href="/{{ $query }}">{{ config('seo.name') }}</a><span aria-hidden="true">›</span><span>{{ $t('seo.tools') }}</span></nav>
            <h1 class="tp-title">{{ $t('seo.toolsTitle') }}</h1>
            <p class="tp-lead">{{ $meta['description'] }}</p>
            <div class="tp-actions">
                <a href="/board" class="lp-btn">{{ $t('about.openBoard') }}{!! $i['PiArrowRightBold'] !!}</a>
            </div>
            {{-- Jumps to each group. --}}
            <ul class="tp-jumps">
                @foreach ($groups as $group)
                <li><a href="#{{ $group['id'] }}" style="--hue: {{ $looks["group:{$group['id']}"]['hue'] }}">{!! $looks["group:{$group['id']}"]['icon'] !!}<span>{{ $group['name'] }}</span><b>{{ count($group['tools']) }}</b></a></li>
                @endforeach
            </ul>
        </div>
    </header>

    <main class="lp-wrap tp-groups">
        @include('seo.list')
    </main>

    <section class="tp-call">
        <div class="lp-wrap">
            <h2>{{ $t('land.finalTitle') }}</h2>
            <p>{{ $t('land.finalText') }}</p>
            <a href="/board" class="lp-btn lp-btn-ink">{{ $t('about.openBoard') }}{!! $i['PiArrowRightBold'] !!}</a>
        </div>
    </section>

    @include('seo.bottom')
</article>
</body>
</html>
