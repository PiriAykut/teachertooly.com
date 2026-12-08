{{-- The bar of the tool pages (/tools and each tool): the same one as the landing page, with the
     language menu. --}}
<nav class="lp-nav" aria-label="TeacherTooly">
    <div class="lp-wrap lp-nav-row">
        <a href="/{{ $query }}" class="lp-brand">@include('seo.logo', ['size' => 'h-9 w-9'])<span>TeacherTooly</span></a>
        <div class="lp-nav-links">
            <a href="/tools{{ $query }}" @if ($here === 'tools') aria-current="page" @endif>{{ $t('land.navTools') }}</a>
            <a href="/{{ $query }}#features">{{ $t('land.navFeatures') }}</a>
            <a href="/{{ $query }}#plans">{{ $t('land.navPlans') }}</a>
            <a href="/{{ $query }}#contact">{{ $t('land.contact.title') }}</a>
        </div>
        <div class="lp-nav-actions">
            <details class="lp-lang" data-language>
                <summary class="lp-lang-button" aria-label="{{ $t('land.language') }}" title="{{ $t('land.language') }}">{!! $i['PiTranslateDuotone'] !!}<span class="lp-lang-code">{{ strtoupper($lang) }}</span></summary>
                <ul class="lp-lang-menu">
                    @foreach ($data['languages'] as $code => $other)
                    <li><a href="?lang={{ $code }}" lang="{{ $code }}" hreflang="{{ $code }}" data-lang="{{ $code }}" @if ($code === $lang) aria-current="true" @endif><span>{{ $other['label'] }}</span>@if ($code === $lang){!! $i['PiCheckBold'] !!}@endif</a></li>
                    @endforeach
                </ul>
            </details>
            <a href="/board" class="primary-button lp-nav-cta">{{ $t('about.openBoard') }}{!! $i['PiArrowRightBold'] !!}</a>
        </div>
    </div>
</nav>
