{{-- The landing page (/about): plain Blade, no React. It wears the app's own stylesheet; the
     few things that depend on the visitor's browser are done by the small script at the end. --}}
@php
    $i = $data['icons'];
    $count = $data['count'];
    $languages = $data['languageCount'];
@endphp
<!DOCTYPE html>
<html lang="{{ $lang }}" dir="{{ $page['dir'] }}">
<head>
    @include('seo.head')
    @include('seo.language')
    @vite('resources/js/index.css')
    @if (app()->isProduction() && config('seo.adsense'))
    <meta name="google-adsense-account" content="{{ config('seo.adsense') }}">
    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={{ config('seo.adsense') }}" crossorigin="anonymous"></script>
    @endif
</head>
<body>
<article class="lp">
    <nav class="lp-nav" aria-label="TeacherTooly">
        <div class="lp-wrap lp-nav-row">
            <a href="/{{ $query }}" class="lp-brand">@include('seo.logo', ['size' => 'h-9 w-9'])<span>TeacherTooly</span></a>
            <div class="lp-nav-links">
                <a href="#features">{{ $t('land.navFeatures') }}</a>
                <a href="#second-screen">{{ $t('land.pair.title') }}</a>
                <a href="#modules">{{ $t('land.navTools') }}</a>
                <a href="#plans">{{ $t('land.navPlans') }}</a>
                <a href="#contact">{{ $t('land.contact.title') }}</a>
            </div>
            <div class="lp-nav-actions">
                <select class="lp-lang" aria-label="{{ $t('land.language') }}" data-language>
                    @foreach ($data['languages'] as $code => $other)
                    <option value="{{ $code }}" @selected($code === $lang)>{{ $other['label'] }}</option>
                    @endforeach
                </select>
                <a href="/login" class="lp-nav-quiet" data-guest>{{ $t('acct.signIn') }}</a>
                <a href="/profile" class="lp-nav-quiet" data-member hidden>{!! $i['PiUserCircleDuotone'] !!}<span data-name></span></a>
                <a href="/board" class="primary-button lp-nav-cta">{{ $t('about.openBoard') }}{!! $i['PiArrowRightBold'] !!}</a>
            </div>
        </div>
    </nav>

    <header class="lp-hero">
        <div class="lp-wrap lp-hero-grid">
            <div class="lp-hero-text">
                <h1 class="lp-title">{{ $t('app.slogan') }}</h1>
                <p class="lp-lead">{{ $t('about.lead') }}</p>
                <div class="lp-actions">
                    <a href="/board" class="hero-button lp-cta">{{ $t('about.openBoard') }}{!! $i['PiArrowRightBold'] !!}</a>
                    <a href="/register" class="hero-button-quiet lp-cta" data-guest>{{ $t('auth.register') }}</a>
                    <a href="#modules" class="hero-button-quiet lp-cta" data-member hidden>{{ $t('about.seeModules', ['n' => $count]) }}</a>
                </div>
                <ul class="lp-trust">
                    <li>{!! $i['PiCheckCircleFill'] !!}{{ $t('land.statInstall') }}</li>
                    <li>{!! $i['PiCheckCircleFill'] !!}{{ $t('about.hl.touch') }}</li>
                    <li>{!! $i['PiCheckCircleFill'] !!}{{ $t('about.hl.languages', ['n' => $languages]) }}</li>
                </ul>
            </div>
            {{-- A picture of the board in use: a drawing, a timer, the name wheel, a poll, the dock. --}}
            <div class="ab-preview lp-preview" aria-hidden="true">
                <div class="ab-preview-board">
                    <svg class="ab-preview-ink" viewBox="0 0 320 150" fill="none">
                        <path d="M18 104c22-58 50-64 66-24s40 30 58-8 46-44 70-14 40 26 62-6" />
                        <path class="ab-preview-ink-2" d="M196 122c18 8 46 8 74-4" />
                    </svg>
                    <div class="ab-preview-note" dir="ltr">7 × 8 = 56</div>
                    <div class="ab-preview-timer">{!! $i['PiHourglassMediumDuotone'] !!}<span>04:32</span></div>
                    <div class="ab-preview-wheel"><i></i></div>
                    <img class="ab-preview-sticker" src="{{ $data['sticker'] }}" alt="">
                    <div class="ab-preview-dock">{!! implode('', $data['previewDock']) !!}</div>
                </div>
                <div class="lp-float lp-float-poll">{!! $i['PiChartBarDuotone'] !!}<span class="lp-bars"><i></i><i></i><i></i></span></div>
                <div class="lp-float lp-float-name">{!! $i['PiSpinnerBallDuotone'] !!}<b>{{ $page['greeting'] }}!</b></div>
            </div>
        </div>
    </header>

    <div class="lp-wrap lp-body">
        <ul class="lp-stats">
            <li><b>{{ $count }}</b><span>{{ $t('land.statTools') }}</span></li>
            <li><b>{{ $languages }}</b><span>{{ trim($t('about.hl.languages', ['n' => ''])) }}</span></li>
            <li><b>{{ $data['themeCount'] }}</b><span>{{ $t('settings.theme') }}</span></li>
            <li><b>0</b><span>{{ $t('land.statInstall') }}</span></li>
        </ul>

        <section aria-labelledby="lp-how">
            <div class="ab-heading lp-center"><h2 id="lp-how">{{ $t('land.howTitle') }}</h2></div>
            <ol class="lp-steps">
                @foreach (['PiPresentationChartDuotone', 'PiSquaresFourDuotone', 'PiHandPointingDuotone'] as $icon)
                <li class="lp-step">
                    <span class="lp-step-number" aria-hidden="true">{{ $loop->iteration }}</span>
                    <span class="lp-step-icon" aria-hidden="true">{!! $i[$icon] !!}</span>
                    <h3>{{ $t("land.step{$loop->iteration}.title") }}</h3>
                </li>
                @endforeach
            </ol>
        </section>

        <section id="features" aria-labelledby="about-highlights" class="scroll-mt-24">
            <div class="ab-heading lp-center"><h2 id="about-highlights">{{ $t('about.highlightsTitle') }}</h2></div>
            <ul class="lp-features">
                @foreach ($data['highlights'] as $item)
                <li class="lp-feature">
                    <span class="lp-feature-icon" aria-hidden="true">{!! $item['icon'] !!}</span>
                    <span>{{ $t("about.hl.{$item['id']}", ['n' => $languages]) }}</span>
                </li>
                @endforeach
            </ul>
        </section>

        <section id="second-screen" aria-labelledby="lp-pair" class="scroll-mt-24">
            <div class="ab-heading lp-center"><h2 id="lp-pair">{{ $t('land.pair.title') }}</h2></div>
            <p class="lp-pair-lead">{{ $t('land.pair.lead') }}</p>
            <ul class="lp-features">
                @foreach (['join' => 'PiQrCodeDuotone', 'same' => 'PiDevicesDuotone', 'video' => 'PiPlayPauseDuotone', 'pause' => 'PiPauseCircleDuotone'] as $key => $icon)
                <li class="lp-feature">
                    <span class="lp-feature-icon" aria-hidden="true">{!! $i[$icon] !!}</span>
                    <span>{{ $t("land.pair.$key") }}</span>
                </li>
                @endforeach
            </ul>
            <p class="lp-pair-action"><a href="/pair" class="secondary-button">{{ $t('land.pair.cta') }}</a></p>
        </section>

        <section id="modules" aria-labelledby="about-modules" class="scroll-mt-24">
            <div class="ab-heading"><h2 id="about-modules">{{ $t('about.modulesTitle') }} <span class="ab-heading-count">{{ $count }}</span></h2></div>
            <div class="flex flex-col gap-4">
                @foreach ($data['sections'] as $section)
                <div class="ab-group" style="--hue: {{ $section['hue'] }}">
                    <div class="ab-group-head">
                        <span class="ab-group-badge" aria-hidden="true">{!! $section['icon'] !!}</span>
                        <h3 class="ab-group-title">{{ $t("about.section.{$section['id']}") }}</h3>
                        <span class="ab-group-count">{{ count($section['items']) }}</span>
                    </div>
                    <ul class="ab-tools lp-tools">
                        @foreach ($section['items'] as $item)
                        <li>
                            <a href="{{ ($item['tool'] ?? false) ? '/board?tool=' . $item['id'] : '/board' }}" class="ab-tool">
                                <span class="ab-tool-icon" aria-hidden="true">{!! $item['icon'] !!}</span>
                                <span class="ab-tool-name">{{ $t($item['label'] ?? "tool.{$item['id']}") }}</span>
                            </a>
                        </li>
                        @endforeach
                    </ul>
                </div>
                @endforeach
            </div>
        </section>

        <section id="plans" aria-labelledby="about-plans" class="scroll-mt-24">
            <div class="ab-heading"><h2 id="about-plans">{{ $t('plans.title') }}</h2></div>
            <div class="ab-plans">
                <div class="ab-plan">
                    <h3 class="ab-plan-name">{{ $t('acct.free') }}</h3>
                    <div class="pro-price"><p class="pro-price-main"><b>{{ $page['prices']['free'] }}</b><span>{{ $t('price.forever') }}</span></p></div>
                    <ul class="ab-plan-list">
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('plans.free1', ['n' => $count]) }}</li>
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('plans.free2') }}</li>
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('roster.plan') }}</li>
                        @if ($limits)<li data-muted="">{!! $i['PiCheckBold'] !!}{{ $t('plans.freeReset') }}</li>@endif
                    </ul>
                    <a href="/register" class="secondary-button mt-auto w-full" data-guest>{{ $t('auth.register') }}</a>
                    <a href="/board" class="secondary-button mt-auto w-full" data-member hidden>{{ $t('about.openBoard') }}</a>
                </div>
                <div class="ab-plan" data-pro="">
                    <h3 class="ab-plan-name">{!! $i['PiCrownSimpleFill'] !!}{{ $t('acct.pro') }}</h3>
                    <div class="pro-price">
                        <p class="pro-price-main"><b>{{ $page['prices']['yearly'] }}</b><span>{{ $t('price.perYear') }}</span></p>
                        <p class="pro-price-alt">{{ $t('price.orMonthly', ['price' => $page['prices']['monthly']]) }}<span class="pro-price-save">{{ $t('price.save', ['n' => $data['yearlySaving']]) }}</span></p>
                    </div>
                    <ul class="ab-plan-list">
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('plans.proKeep') }}</li>
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('pro.f6') }}</li>
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('pro.f5') }}</li>
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('pro.f4') }}</li>
                        @if ($limits)<li>{!! $i['PiCheckBold'] !!}{{ $t('pro.f2', ['n' => 8]) }}</li>@endif
                    </ul>
                    <div class="mt-auto">
                        <a href="/register" class="hero-button w-full" data-guest>{{ $t('auth.register') }}</a>
                        {{-- A member pays at the checkout when there is one, otherwise asks from the profile page. --}}
                        <a href="{{ config('seo.pro_url') ?: '/profile' }}" class="hero-button w-full" data-upgrade hidden>{!! $i['PiCrownSimpleFill'] !!}{{ $t('acct.goPro') }}</a>
                        <p class="pro-have" data-have hidden>{{ $t('pro.have') }}</p>
                    </div>
                </div>
            </div>
        </section>

        <section id="updates" aria-labelledby="about-updates" class="scroll-mt-24">
            <div class="ab-heading"><h2 id="about-updates">{!! $i['PiSparkleDuotone'] !!}{{ $t('updates.title') }}</h2></div>
            {{-- The newest release is open; the others and their longer lists wait behind a button. --}}
            <ol class="update-list">
                @foreach ($data['updates'] as $release)
                <li class="update-release" data-latest="{{ $loop->first ? 'true' : 'false' }}" @if (! $loop->first) data-older @endif>
                    <div class="update-meta">
                        <time datetime="{{ $release['id'] }}" class="update-date">{{ $page['dates'][$release['id']] }}</time>
                        @if ($loop->first)<span class="update-badge">{{ $t('updates.new') }}</span>@endif
                    </div>
                    <h3 class="update-title">{{ $t("updates.{$release['id']}.title") }}</h3>
                    <ul class="update-items">
                        @foreach ($release['items'] as $item)
                        <li class="update-item" @if ($loop->index >= 3) data-older @endif>
                            <span class="update-icon" aria-hidden="true">{!! $item['icon'] !!}</span>
                            <span>{{ $t("updates.{$release['id']}.{$item['id']}") }}</span>
                        </li>
                        @endforeach
                    </ul>
                </li>
                @endforeach
            </ol>
            <button type="button" class="secondary-button mx-auto mt-4 flex" aria-expanded="false" data-more
                data-more-text="{{ $t('updates.more') }}" data-less-text="{{ $t('updates.showLess') }}" hidden>
                <span>{{ $t('updates.more') }}</span>{!! $i['PiCaretDownBold'] !!}
            </button>
        </section>
    </div>

    @include('seo.contact')

    <section class="lp-final" aria-labelledby="lp-final">
        <div class="lp-wrap lp-final-inner">
            @include('seo.logo', ['size' => 'lp-final-logo'])
            <h2 id="lp-final">{{ $t('land.finalTitle') }}</h2>
            <p>{{ $t('land.finalText') }}</p>
            <a href="/board" class="hero-button lp-cta">{{ $t('about.openBoard') }}{!! $i['PiArrowRightBold'] !!}</a>
        </div>
    </section>

    <footer class="lp-footer">
        <div class="lp-wrap lp-footer-row">
            <span class="lp-brand">@include('seo.logo', ['size' => 'h-7 w-7'])<span>TeacherTooly</span></span>
            <p id="about-contact" class="lp-footer-contact">
                {!! $i['PiEnvelopeSimpleDuotone'] !!}<span>{{ $t('about.contactTitle') }}</span>
                <a href="mailto:temhaangelio@gmail.com">temhaangelio@gmail.com</a>
            </p>
            <a href="/tools{{ $query }}">{{ $t('land.navTools') }}</a>
            <a href="/licenses">{{ $t('licenses.title') }}</a>
            <a href="/privacy">{{ $t('privacy.link') }}</a>
        </div>
    </footer>
</article>
<script>
    (function () {
        var read = function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } };
        var save = function (key, value) { try { localStorage.setItem(key, value); } catch (e) {} };
        var all = function (selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); };

        // Reading this page counts as having seen what's new.
        save('ftt-seen-update', @json($data['updates'][0]['id']));

        document.querySelector('[data-language]').addEventListener('change', function () {
            save('ftt-language', this.value);
            location.href = '/?lang=' + this.value;
        });

        var user = null;
        try { if (read('ftt-token')) user = JSON.parse(read('ftt-user')); } catch (e) {}
        if (user) {
            all('[data-guest]').forEach(function (e) { e.hidden = true; });
            all('[data-member]').forEach(function (e) { e.hidden = false; });
            document.querySelector('[data-name]').textContent = user.name || user.email;
            document.querySelector(user.plan === 'pro' ? '[data-have]' : '[data-upgrade]').hidden = false;
        }

        var more = document.querySelector('[data-more]');
        var older = all('[data-older]');
        var show = function (open) {
            older.forEach(function (e) { e.hidden = !open; });
            more.setAttribute('aria-expanded', String(open));
            more.querySelector('span').textContent = open ? more.dataset.lessText : more.dataset.moreText;
        };
        more.hidden = false;
        show(false);
        more.addEventListener('click', function () { show(more.getAttribute('aria-expanded') !== 'true'); });

        // The saved color theme, as the app applies it.
        var themes = @json($data['themeColors']);
        var theme = themes[read('ftt-theme')];
        if (theme) Object.keys(theme).forEach(function (name) { document.documentElement.style.setProperty(name, theme[name]); });
    })();
</script>
@if (app()->isProduction() && config('seo.analytics_script'))
<script defer src="{{ config('seo.analytics_script') }}"></script>
@endif
</body>
</html>
