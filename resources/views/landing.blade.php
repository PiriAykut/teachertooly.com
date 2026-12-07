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
            <ul class="lp-why">
                @foreach ($data['highlights'] as $item)
                <li style="--hue: {{ [145, 217, 190, 28, 265, 345][$loop->index % 6] }}">
                    <span class="lp-why-icon" aria-hidden="true">{!! $item['icon'] !!}</span>
                    <h3>{{ $t("about.hl.{$item['id']}", ['n' => $languages]) }}</h3>
                    <p>{{ $t("about.hl.{$item['id']}.text", ['n' => $languages]) }}</p>
                    @if ($item['id'] === 'languages')
                    <p class="lp-why-hello" aria-hidden="true">
                        @foreach ($data['languages'] as $code => $other)<span lang="{{ $code }}">{{ $other['greeting'] }}</span>@endforeach
                    </p>
                    @elseif ($item['id'] === 'themes')
                    <p class="lp-why-themes" aria-hidden="true">
                        @foreach ($data['themeColors'] as $colors)<i style="background: rgb({{ $colors['--brand-600'] }})"></i>@endforeach
                    </p>
                    @endif
                </li>
                @endforeach
            </ul>
        </section>

        <section id="second-screen" aria-labelledby="lp-pair" class="lp-second scroll-mt-24">
            <div class="lp-second-text">
                <div class="lp-second-head">
                    <h2 id="lp-pair">{{ $t('land.pair.title') }}</h2>
                    <p>{{ $t('land.pair.lead') }}</p>
                </div>
                <ul class="lp-second-list">
                    @foreach (['join' => 'PiQrCodeDuotone', 'same' => 'PiDevicesDuotone', 'video' => 'PiPlayPauseDuotone', 'pause' => 'PiPauseCircleDuotone'] as $key => $icon)
                    <li><span aria-hidden="true">{!! $i[$icon] !!}</span><p>{{ $t("land.pair.$key") }}</p></li>
                    @endforeach
                </ul>
                <a href="/pair" class="hero-button lp-second-cta">{{ $t('land.pair.cta') }}{!! $i['PiArrowRightBold'] !!}</a>
            </div>
            {{-- The same lesson on the board and on a phone. --}}
            <div class="lp-mirror" aria-hidden="true" dir="ltr">
                <div class="lp-mirror-board">
                    <div class="lp-mirror-note">7 × 8 = 56</div>
                    <div class="lp-mirror-timer">{!! $i['PiHourglassMediumDuotone'] !!}<span>04:32</span></div>
                    <svg viewBox="0 0 320 90" fill="none"><path d="M14 62c26-52 52-56 70-20s42 26 60-8 46-38 70-12 40 22 92-8" /></svg>
                </div>
                <span class="lp-mirror-stand"></span>
                <div class="lp-mirror-link">{!! $i['PiDevicesDuotone'] !!}<i></i><i></i><i></i></div>
                <div class="lp-mirror-phone">
                    <div class="lp-mirror-note">7 × 8 = 56</div>
                    <div class="lp-mirror-timer">{!! $i['PiHourglassMediumDuotone'] !!}<span>04:32</span></div>
                    <svg viewBox="0 0 320 90" fill="none"><path d="M14 62c26-52 52-56 70-20s42 26 60-8 46-38 70-12 40 22 92-8" /></svg>
                </div>
                <div class="lp-mirror-qr">{!! $i['PiQrCodeDuotone'] !!}</div>
            </div>
        </section>

        <section id="modules" aria-labelledby="about-modules" class="scroll-mt-24">
            <div class="ab-heading lp-center"><h2 id="about-modules">{{ $t('about.modulesTitle') }} <span class="ab-heading-count">{{ $count }}</span></h2></div>
            {{-- Shows one group or all of them. Without the script every group is on the page. --}}
            <div class="lp-kinds" role="group" aria-labelledby="about-modules" data-kinds hidden>
                @foreach ($data['sections'] as $section)
                <button type="button" aria-pressed="false" data-kind="{{ $section['id'] }}" style="--hue: {{ $section['hue'] }}">
                    {!! $section['icon'] !!}<span>{{ $t("about.section.{$section['id']}") }}</span><b>{{ count($section['items']) }}</b>
                </button>
                @endforeach
            </div>
            <div class="lp-kits">
                @foreach ($data['sections'] as $section)
                <div class="lp-kit" style="--hue: {{ $section['hue'] }}" data-group="{{ $section['id'] }}">
                    <div class="lp-kit-head">
                        <span class="lp-kit-badge" aria-hidden="true">{!! $section['icon'] !!}</span>
                        <h3>{{ $t("about.section.{$section['id']}") }}</h3>
                        <span class="lp-kit-count">{{ count($section['items']) }}</span>
                    </div>
                    <ul class="lp-kit-tools">
                        @foreach ($section['items'] as $item)
                        <li>
                            <a href="{{ ($item['tool'] ?? false) ? '/board?tool=' . $item['id'] : '/board' }}">
                                <span aria-hidden="true">{!! $item['icon'] !!}</span>
                                <b>{{ $t($item['label'] ?? "tool.{$item['id']}") }}</b>
                            </a>
                        </li>
                        @endforeach
                    </ul>
                </div>
                @endforeach
            </div>
        </section>

        @php
            // The same rules as the script below and the app (Pricing::final and ::unit).
            $money = fn (float $amount) => \App\Code\Services\Pricing::format($amount, $lang);
            $pro = $pricing['pro'];
            $year = \App\Code\Services\Pricing::final($pro['yearly'], $pro['discount']);
            $month = \App\Code\Services\Pricing::final($pro['monthly'], $pro['discount']);
            $saving = (int) round((1 - $year / ($month * 12)) * 100);
            // Only the periods the admin sells are shown.
            $byYear = in_array('yearly', $pricing['periods'], true);
            $both = count($pricing['periods']) > 1;
            $corp = $pricing['corporate'];
            $users = max($corp['min_users'], min(10, $corp['max_users']));
            $unit = \App\Code\Services\Pricing::final(\App\Code\Services\Pricing::unit($corp['tiers'], $users), $corp['discount']);
            $off = (int) round((1 - $unit / $corp['tiers'][0]['price']) * 100);
            $priceWords = ['off' => $t('price.off'), 'until' => $t('price.until'), 'month' => $t('price.orMonthly'), 'save' => $t('price.save'), 'perYear' => $t('price.perYear'), 'perMonth' => $t('price.perMonth')];
        @endphp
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
                        <p class="pro-price-main"><s class="price-old" data-pro-old @if (!$pro['discount']) hidden @endif>{{ $money($pro[$byYear ? 'yearly' : 'monthly']) }}</s><b data-pro-year>{{ $money($byYear ? $year : $month) }}</b><span data-pro-per>{{ $t($byYear ? 'price.perYear' : 'price.perMonth') }}</span></p>
                        <p class="price-off" data-pro-off @if (!$pro['discount']) hidden @endif>@if ($pro['discount']){{ $t('price.off', ['n' => $pro['discount']['percent']]) }} · {{ $t('price.until', ['date' => $pro['discount']['until']]) }}@endif</p>
                        <p class="pro-price-alt" data-pro-alt @if (!$both) hidden @endif><span data-pro-month>{{ $t('price.orMonthly', ['price' => $money($month)]) }}</span><span class="pro-price-save" data-pro-save @if ($saving <= 0) hidden @endif>{{ $t('price.save', ['n' => $saving]) }}</span></p>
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
                        {{-- A member pays on the payment page, or at an outside checkout when one is set. --}}
                        <a href="{{ config('seo.pro_url') ?: '/checkout?plan=pro' }}" class="hero-button w-full" data-upgrade hidden>{!! $i['PiCrownSimpleFill'] !!}{{ $t('acct.goPro') }}</a>
                        <p class="pro-have" data-have hidden>{{ $t('pro.have') }}</p>
                    </div>
                </div>
                <div class="ab-plan" data-corp>
                    <h3 class="ab-plan-name">{{ $t('plans.corp') }}</h3>
                    <p class="pf-muted">{{ $t('plans.corpLead') }}</p>
                    <label class="corp-range">
                        <span>{{ $t('plans.corpUsers') }}<output data-corp-users>{{ $users }}</output></span>
                        <input type="range" min="{{ $corp['min_users'] }}" max="{{ $corp['max_users'] }}" value="{{ $users }}" data-corp-range>
                    </label>
                    <div class="pro-price">
                        <p class="pro-price-main"><s class="price-old" data-corp-old @if ($off <= 0) hidden @endif>{{ $money($corp['tiers'][0]['price']) }}</s><b data-corp-unit>{{ $money($unit) }}</b><span>{{ $t('plans.corpPerUser') }}</span></p>
                        <p class="price-off" data-corp-off @if ($off <= 0) hidden @endif>{{ $t('price.off', ['n' => $off]) }}</p>
                        <p class="corp-total">{{ $t('plans.corpTotal') }}: <b data-corp-total>{{ $money($unit * $users) }}</b></p>
                    </div>
                    <ul class="ab-plan-list">
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('plans.corp1') }}</li>
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('plans.corp2') }}</li>
                    </ul>
                    <a href="/checkout?plan=corporate&users={{ $users }}" class="secondary-button mt-auto w-full" data-corp-buy>{{ $t('plans.corpBuy') }}</a>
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
                <a href="mailto:{{ config('seo.contact_email') }}">{{ config('seo.contact_email') }}</a>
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

        // The tool groups: pressing one shows it alone, pressing it again shows all.
        var kinds = document.querySelector('[data-kinds]');
        kinds.hidden = false;
        kinds.addEventListener('click', function (event) {
            var pressed = event.target.closest('button');
            if (!pressed) return;
            var only = pressed.getAttribute('aria-pressed') === 'true' ? null : pressed.dataset.kind;
            all('[data-kind]').forEach(function (e) { e.setAttribute('aria-pressed', String(e.dataset.kind === only)); });
            all('[data-group]').forEach(function (e) { e.hidden = only !== null && e.dataset.group !== only; });
        });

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

        // Prices: drawn from what the server sent, then from the visitor's own day.
        (function () {
            var pricing = @json($pricing);
            var words = @json($priceWords);
            var lang = document.documentElement.lang;
            var one = function (name) { return document.querySelector('[data-' + name + ']'); };
            var fill = function (text, values) { return Object.keys(values).reduce(function (out, key) { return out.replace('{' + key + '}', values[key]); }, text); };
            var money = function (amount) {
                var digits = amount % 1 ? 2 : 0;
                return new Intl.NumberFormat(lang, { style: 'currency', currency: pricing.currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount);
            };
            var final = function (price, discount) { return Math.round(price * (100 - (discount ? discount.percent : 0))) / 100; };
            var day = function (date) { return new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(new Date(date + 'T12:00:00')); };
            var show = function (element, text) { element.hidden = !text; element.textContent = text; };
            var range = one('corp-range');

            var school = function () {
                var corp = pricing.corporate;
                var users = Number(range.value);
                var tier = corp.tiers.filter(function (t) { return t.upto === null || users <= t.upto; })[0] || corp.tiers[corp.tiers.length - 1];
                var unit = final(tier.price, corp.discount);
                var usual = corp.tiers[0].price;
                var off = Math.round((1 - unit / usual) * 100);
                range.style.setProperty('--fill', (corp.max_users > corp.min_users ? (users - corp.min_users) / (corp.max_users - corp.min_users) * 100 : 100) + '%');
                one('corp-users').textContent = users;
                show(one('corp-old'), off > 0 ? money(usual) : '');
                one('corp-unit').textContent = money(unit);
                show(one('corp-off'), off > 0 ? fill(words.off, { n: off }) + (corp.discount ? ' · ' + fill(words.until, { date: day(corp.discount.until) }) : '') : '');
                one('corp-total').textContent = money(Math.round(unit * users * 100) / 100);
                one('corp-buy').href = '/checkout?plan=corporate&users=' + users;
            };
            var draw = function () {
                var pro = pricing.pro;
                var year = final(pro.yearly, pro.discount);
                var month = final(pro.monthly, pro.discount);
                var saving = Math.round((1 - year / (month * 12)) * 100);
                var byYear = pricing.periods.indexOf('yearly') > -1;
                show(one('pro-old'), pro.discount ? money(byYear ? pro.yearly : pro.monthly) : '');
                one('pro-year').textContent = money(byYear ? year : month);
                one('pro-per').textContent = byYear ? words.perYear : words.perMonth;
                one('pro-alt').hidden = pricing.periods.length < 2;
                show(one('pro-off'), pro.discount ? fill(words.off, { n: pro.discount.percent }) + ' · ' + fill(words.until, { date: day(pro.discount.until) }) : '');
                one('pro-month').textContent = fill(words.month, { price: money(month) });
                show(one('pro-save'), saving > 0 ? fill(words.save, { n: saving }) : '');
                range.min = pricing.corporate.min_users;
                range.max = pricing.corporate.max_users;
                school();
            };

            range.addEventListener('input', school);
            draw();
            var zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
            fetch('/api/plans/info', { method: 'POST', headers: { Accept: 'application/json', 'X-Timezone': zone } })
                .then(function (response) { return response.json(); })
                .then(function (result) { if (result.status) { pricing = result.data; draw(); } })
                .catch(function () {});
        })();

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
