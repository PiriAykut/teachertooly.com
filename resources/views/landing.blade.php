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
    @include('seo.gtm-head')
    @include('seo.head')
    @include('seo.language')
    @vite('resources/js/index.css')
    @if (app()->isProduction() && config('seo.adsense'))
    <meta name="google-adsense-account" content="{{ config('seo.adsense') }}">
    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={{ config('seo.adsense') }}" crossorigin="anonymous"></script>
    @endif
</head>
<body>
@include('seo.gtm-body')
<article class="lp">
    <nav class="lp-nav" aria-label="TeacherTooly">
        <div class="lp-wrap lp-nav-row">
            <a href="/{{ $query }}" class="lp-brand">@include('seo.logo', ['size' => 'h-9 w-9'])<span>TeacherTooly</span></a>
            <div class="lp-nav-links">
                <a href="#lab">{{ $t('module.short.lab') }}</a>
                <a href="#modules">{{ $t('land.navTools') }}</a>
                <a href="#features">{{ $t('land.navFeatures') }}</a>
                <a href="#second-screen">{{ $t('land.pair.title') }}</a>
                <a href="#plans">{{ $t('land.navPlans') }}</a>
                <a href="#contact">{{ $t('land.contact.title') }}</a>
            </div>
            <div class="lp-nav-actions">
                <details class="lp-lang" data-language>
                    <summary class="lp-lang-button" aria-label="{{ $t('land.language') }}" title="{{ $t('land.language') }}">{!! $i['PiTranslateDuotone'] !!}<span class="lp-lang-code">{{ strtoupper($lang) }}</span></summary>
                    <ul class="lp-lang-menu">
                        @foreach ($data['languages'] as $code => $other)
                        <li><a href="/?lang={{ $code }}" lang="{{ $code }}" hreflang="{{ $code }}" data-lang="{{ $code }}" @if ($code === $lang) aria-current="true" @endif><span>{{ $other['label'] }}</span>@if ($code === $lang){!! $i['PiCheckBold'] !!}@endif</a></li>
                        @endforeach
                    </ul>
                </details>
                <a href="/login" class="lp-nav-quiet" data-guest>{{ $t('acct.signIn') }}</a>
                <a href="/profile" class="lp-nav-quiet" data-member hidden>{!! $i['PiUserCircleDuotone'] !!}<span data-name></span></a>
                <a href="/board" class="primary-button lp-nav-cta">{{ $t('about.openBoard') }}{!! $i['PiArrowRightBold'] !!}</a>
            </div>
        </div>
    </nav>

    <header class="lp-band lp-hero">
        <div class="lp-wrap">
            {{-- The hero is the board itself: the pitch is written on its screen, beside tools at work. --}}
            <div class="lp-board">
                <span class="lp-mount" aria-hidden="true"></span>
                <div class="lp-panel">
                    <div class="lp-screen">
                        <div class="lp-hero-text">
                            {{-- The second sentence of the headline takes its own line, in the marker's colour. --}}
                            @php $headline = preg_split('/(?<=[.。۔।])\s*/u', $t('land.heroTitle'), 2); @endphp
                            <h1 class="lp-title">{{ $headline[0] }}@if (! empty($headline[1])) <span>{{ $headline[1] }}</span>@endif</h1>
                            <p class="lp-lead">{{ $t('land.heroLead') }}</p>
                            <div class="lp-actions">
                                <a href="/board" class="lp-btn">{{ $t('about.openBoard') }}{!! $i['PiArrowRightBold'] !!}</a>
                                <a href="/register" class="lp-btn lp-btn-quiet" data-guest>{{ $t('auth.register') }}</a>
                                <a href="#modules" class="lp-btn lp-btn-quiet" data-member hidden>{{ $t('about.seeModules', ['n' => $count]) }}</a>
                            </div>
                        </div>
                        <div class="lp-art" aria-hidden="true">
                            <p class="lp-art-hello">{{ $page['greeting'] }}!</p>
                            <div class="lp-art-timer">{!! $i['PiHourglassMediumDuotone'] !!}<span data-timer>04:32</span></div>
                            <svg class="lp-art-ink" viewBox="0 0 320 150" fill="none">
                                <path pathLength="1" d="M18 104c22-58 50-64 66-24s40 30 58-8 46-44 70-14 40 26 62-6" />
                                <path pathLength="1" class="lp-art-ink-2" d="M196 128c18 8 46 8 74-4" />
                            </svg>
                            <div class="lp-art-note" dir="ltr">7 × 8 = 56</div>
                            <div class="lp-art-wheel"><span><i></i></span></div>
                            <div class="lp-art-poll">{!! $i['PiChartBarDuotone'] !!}<span class="lp-bars"><i></i><i></i><i></i><i></i></span></div>
                            <img class="lp-art-sticker" src="{{ $data['sticker'] }}" alt="">
                            <div class="lp-art-dock">{!! implode('', $data['previewDock']) !!}</div>
                        </div>
                    </div>
                    {{-- The panel's frame: a camera above, speakers, the maker's name and the keys below. --}}
                    <span class="lp-panel-cam" aria-hidden="true"></span>
                    <div class="lp-panel-chin" aria-hidden="true">
                        <span class="lp-panel-keys"><i class="lp-panel-power"></i><i></i><i></i><i></i><i class="lp-panel-led"></i></span>
                        <span class="lp-panel-name">@include('seo.logo', ['size' => 'lp-panel-logo'])TeacherTooly</span>
                        <span class="lp-panel-grille"></span>
                    </div>
                </div>
                <svg class="lp-tray" viewBox="0 0 380 46" aria-hidden="true">
                    <defs>
                        <linearGradient id="lp-tray-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3cad5" /><stop offset=".45" stop-color="#9aa3b1" /><stop offset="1" stop-color="#6f7887" /></linearGradient>
                        <linearGradient id="lp-pen-white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" /><stop offset="1" stop-color="#d5dbe4" /></linearGradient>
                    </defs>
                    {{-- The shelf: a back wall, the ledge and its front lip. --}}
                    <rect x="6" y="18" width="368" height="16" rx="2" fill="#565e6b" />
                    <path d="M0 33h380l-5 9a6 6 0 0 1-5 3H10a6 6 0 0 1-5-3z" fill="url(#lp-tray-metal)" />
                    <rect x="0" y="32" width="380" height="2.4" rx="1.2" fill="#dfe4eb" />
                    <g transform="translate(20 21) rotate(-2.5)" class="lp-pen lp-pen-blue">
                        <rect class="lp-pen-shade" x="1" y="9.5" width="80" height="3" rx="1.5" />
                        <path class="lp-pen-tip" d="M0 3.2h5v4.6H0a2.3 2.3 0 0 1 0-4.6z" />
                        <rect class="lp-pen-neck" x="4.5" y="1.6" width="5" height="7.8" rx="1" />
                        <rect class="lp-pen-body" x="9" y="0" width="50" height="11" rx="2.2" />
                        <rect class="lp-pen-band" x="14" y="0" width="5" height="11" />
                        <rect class="lp-pen-cap" x="57" y="-0.6" width="25" height="12.2" rx="3" />
                        <rect class="lp-pen-clip" x="61" y="1.4" width="17" height="1.6" rx="0.8" />
                        <rect class="lp-pen-shine" x="11" y="1.6" width="44" height="1.8" rx="0.9" />
                    </g>
                    <g transform="translate(112 21) rotate(1.5)" class="lp-pen lp-pen-red">
                        <rect class="lp-pen-shade" x="1" y="9.5" width="80" height="3" rx="1.5" />
                        <path class="lp-pen-tip" d="M0 3.2h5v4.6H0a2.3 2.3 0 0 1 0-4.6z" />
                        <rect class="lp-pen-neck" x="4.5" y="1.6" width="5" height="7.8" rx="1" />
                        <rect class="lp-pen-body" x="9" y="0" width="50" height="11" rx="2.2" />
                        <rect class="lp-pen-band" x="14" y="0" width="5" height="11" />
                        <rect class="lp-pen-cap" x="57" y="-0.6" width="25" height="12.2" rx="3" />
                        <rect class="lp-pen-clip" x="61" y="1.4" width="17" height="1.6" rx="0.8" />
                        <rect class="lp-pen-shine" x="11" y="1.6" width="44" height="1.8" rx="0.9" />
                    </g>
                    <g transform="translate(204 21) rotate(-1)" class="lp-pen lp-pen-black">
                        <rect class="lp-pen-shade" x="1" y="9.5" width="80" height="3" rx="1.5" />
                        <path class="lp-pen-tip" d="M0 3.2h5v4.6H0a2.3 2.3 0 0 1 0-4.6z" />
                        <rect class="lp-pen-neck" x="4.5" y="1.6" width="5" height="7.8" rx="1" />
                        <rect class="lp-pen-body" x="9" y="0" width="50" height="11" rx="2.2" />
                        <rect class="lp-pen-band" x="14" y="0" width="5" height="11" />
                        <rect class="lp-pen-cap" x="57" y="-0.6" width="25" height="12.2" rx="3" />
                        <rect class="lp-pen-clip" x="61" y="1.4" width="17" height="1.6" rx="0.8" />
                        <rect class="lp-pen-shine" x="11" y="1.6" width="44" height="1.8" rx="0.9" />
                    </g>
                    {{-- The eraser: a moulded grip over a felt pad. --}}
                    <g transform="translate(306 13) rotate(2)" class="lp-eraser">
                        <rect class="lp-pen-shade" x="1" y="18" width="52" height="3" rx="1.5" />
                        <rect class="lp-eraser-felt" x="0" y="11" width="54" height="9" rx="1.5" />
                        <path class="lp-eraser-grip" d="M3 0h48a4 4 0 0 1 4 4v8H-1V4a4 4 0 0 1 4-4z" />
                        <path class="lp-eraser-ribs" d="M12 3.5v5M20 3.5v5M28 3.5v5M36 3.5v5M44 3.5v5" />
                        <rect class="lp-pen-shine" x="4" y="1.5" width="46" height="1.6" rx="0.8" />
                    </g>
                </svg>
                {{-- The numbers, as sticky notes taped under the board. --}}
                <ul class="lp-notes" data-reveal>
                    <li><b>{{ $count }}</b><span>{{ $t('land.statTools') }}</span></li>
                    <li><b>{{ $languages }}</b><span>{{ trim($t('about.hl.languages', ['n' => ''])) }}</span></li>
                    <li><b>{{ $data['themeCount'] }}</b><span>{{ $t('settings.theme') }}</span></li>
                    <li><b>0</b><span>{{ $t('land.statInstall') }}</span></li>
                </ul>
            </div>
        </div>
    </header>

    <section class="lp-band lp-band-tint lp-how" aria-labelledby="lp-how">
        <div class="lp-wrap">
            <div class="lp-head"><h2 id="lp-how">{{ $t('land.howTitle') }}</h2></div>
            <ol class="lp-flow" data-reveal>
                @foreach ([1 => 'PiPresentationChartDuotone', 2 => 'PiSquaresFourDuotone', 3 => 'PiHandPointingDuotone'] as $step => $icon)
                <li data-step="{{ $step }}">
                    <div class="lp-flow-top">
                        <span class="lp-flow-n" aria-hidden="true">{{ $step }}</span>
                        <span class="lp-flow-icon" aria-hidden="true">{!! $i[$icon] !!}</span>
                    </div>
                    <h3>{{ $t("land.step{$step}.title") }}</h3>
                    <p>{{ $t("land.step{$step}.text") }}</p>
                </li>
                @endforeach
            </ol>
        </div>
    </section>

    {{-- The Lab: pictures of its tools at work, without words in them, so one set serves every language. --}}
    @php $labCount = array_sum(array_column($data['lab']['groups'], 'count')); @endphp
    <section id="lab" class="lp-band lp-lab" aria-labelledby="lp-lab">
        <div class="lp-wrap">
            <div class="lp-head">
                <h2 id="lp-lab">{{ $t('land.lab.title') }}</h2>
                <p>{{ $t('land.lab.lead', ['n' => $labCount]) }}</p>
            </div>
            <ul class="lp-lab-tools" data-reveal>
                @foreach ($data['lab']['shown'] as $id)
                <li style="--i: {{ $loop->index }}">
                    <a href="/lab?tool={{ $id }}">
                        <img src="/landing/lab-{{ $id }}.webp" alt="" width="{{ $loop->first ? 960 : 640 }}" height="{{ $loop->first ? 960 : 400 }}" loading="lazy" decoding="async">
                        <span><b>{{ $t("tool.$id") }}</b>@if ($loop->first)<small>{{ $t("about.mod.$id") }}</small>@endif</span>
                    </a>
                </li>
                @endforeach
            </ul>
            <p class="lp-lab-credit" dir="ltr">BodyParts3D, © The Database Center for Life Science, CC BY 4.0</p>
            <ul class="lp-lab-points">
                @foreach (['safe' => 'PiShieldCheckDuotone', 'grade' => 'PiStudentDuotone', 'hand' => 'PiHandPointingDuotone'] as $key => $icon)
                <li>
                    <span aria-hidden="true">{!! $i[$icon] !!}</span>
                    <div><h3>{{ $t("land.lab.$key.title") }}</h3><p>{{ $t("land.lab.$key.text") }}</p></div>
                </li>
                @endforeach
            </ul>
            <ul class="lp-lab-subjects">
                @foreach ($data['lab']['groups'] as $group)
                <li>{!! $group['icon'] !!}{{ $t("toolgroup.{$group['id']}") }}<b>{{ $group['count'] }}</b></li>
                @endforeach
            </ul>
            <div class="lp-actions">
                <a href="/lab" class="lp-btn lp-btn-sun">{{ $t('land.lab.open') }}{!! $i['PiArrowRightBold'] !!}</a>
                <a href="#modules" class="lp-btn lp-lab-all" data-open-kind="lab">{{ $t('land.lab.all', ['n' => $labCount]) }}</a>
            </div>
        </div>
    </section>

    <section id="modules" class="lp-band" aria-labelledby="about-modules">
        <div class="lp-wrap">
            <div class="lp-head">
                <h2 id="about-modules">{{ $t('about.modulesTitle') }} <span class="lp-head-count">{{ $count }}</span></h2>
                <p>{{ $t('about.modulesHint') }}</p>
            </div>
            {{-- Shows one group or all of them. Without the script every group is on the page. --}}
            <div class="lp-kinds" role="group" aria-labelledby="about-modules" data-kinds data-reveal hidden>
                @foreach ($data['sections'] as $section)
                <button type="button" aria-pressed="false" data-kind="{{ $section['id'] }}" style="--hue: {{ $section['hue'] }}">
                    {!! $section['icon'] !!}<span>{{ $t("about.section.{$section['id']}") }}</span><b>{{ count($section['items']) }}</b>
                </button>
                @endforeach
            </div>
            <div class="lp-kits" data-reveal>
                @foreach ($data['sections'] as $section)
                <div class="lp-kit" style="--hue: {{ $section['hue'] }}" data-group="{{ $section['id'] }}">
                    <div class="lp-kit-head">
                        <span class="lp-kit-badge" aria-hidden="true">{!! $section['icon'] !!}</span>
                        <h3>{{ $t("about.section.{$section['id']}") }}</h3>
                        <span class="lp-kit-count">{{ count($section['items']) }}</span>
                    </div>
                    <ul class="lp-kit-tools">
                        @foreach ($section['items'] as $item)
                        <li style="--i: {{ $loop->index }}">
                            <a href="{{ ($item['tool'] ?? false) ? '/' . ($item['module'] ?? 'board') . '?tool=' . $item['id'] : '/board' }}">
                                <span aria-hidden="true">{!! $item['icon'] !!}</span>
                                <b>{{ $t($item['label'] ?? "tool.{$item['id']}") }}</b>
                                <small>{{ $t("about.mod.{$item['id']}") }}</small>
                            </a>
                        </li>
                        @endforeach
                    </ul>
                </div>
                @endforeach
            </div>
        </div>
    </section>

    <section id="features" class="lp-band lp-band-tint" aria-labelledby="about-highlights">
        <div class="lp-wrap">
            <div class="lp-head"><h2 id="about-highlights">{{ $t('about.highlightsTitle') }}</h2></div>
            <ul class="lp-bento" data-reveal>
                @foreach ($data['highlights'] as $item)
                <li data-id="{{ $item['id'] }}" style="--i: {{ $loop->index }}">
                    <span class="lp-bento-icon" aria-hidden="true">{!! $item['icon'] !!}</span>
                    <h3>{{ $t("about.hl.{$item['id']}", ['n' => $languages]) }}</h3>
                    <p>{{ $t("about.hl.{$item['id']}.text", ['n' => $languages]) }}</p>
                    @if ($item['id'] === 'languages')
                    <p class="lp-bento-hello" aria-hidden="true">
                        @foreach ($data['languages'] as $code => $other)<span lang="{{ $code }}">{{ $other['greeting'] }}</span>@endforeach
                    </p>
                    @elseif ($item['id'] === 'themes')
                    <p class="lp-bento-themes" aria-hidden="true">
                        @foreach ($data['themeColors'] as $colors)<i style="background: rgb({{ $colors['--brand-600'] }})"></i>@endforeach
                    </p>
                    @endif
                </li>
                @endforeach
            </ul>
        </div>
    </section>

    <section id="lesson-plans" class="lp-band lp-how" aria-labelledby="lp-plan">
        <div class="lp-wrap">
            <div class="lp-head">
                <h2 id="lp-plan">{{ $t('land.plan.heading') }}</h2>
                <p>{{ $t('land.plan.lead') }}</p>
            </div>
            <ol class="lp-flow" data-reveal>
                @foreach ([1 => 'PiListChecksDuotone', 2 => 'PiPresentationChartDuotone', 3 => 'PiFloppyDiskDuotone'] as $step => $icon)
                <li data-step="{{ $step }}">
                    <div class="lp-flow-top">
                        <span class="lp-flow-n" aria-hidden="true">{{ $step }}</span>
                        <span class="lp-flow-icon" aria-hidden="true">{!! $i[$icon] !!}</span>
                    </div>
                    <h3>{{ $t("land.plan.step{$step}.title") }}</h3>
                    <p>{{ $t("land.plan.step{$step}.text") }}</p>
                </li>
                @endforeach
            </ol>
            <p class="mt-10 text-center"><a href="/board" class="primary-button">{{ $t('land.plan.cta') }}{!! $i['PiArrowRightBold'] !!}</a></p>
        </div>
    </section>

    <section id="second-screen" class="lp-band lp-band-ink" aria-labelledby="lp-pair">
        <div class="lp-wrap lp-second" data-reveal>
            <div class="lp-second-text">
                <div class="lp-second-head">
                    <h2 id="lp-pair">{{ $t('land.pair.heading') }}</h2>
                    <p>{{ $t('land.pair.lead') }}</p>
                </div>
                <ul class="lp-second-list">
                    @foreach (['join' => 'PiQrCodeDuotone', 'same' => 'PiDevicesDuotone', 'tools' => 'PiHandPointingDuotone', 'video' => 'PiPlayPauseDuotone', 'pause' => 'PiPauseCircleDuotone'] as $key => $icon)
                    <li><span aria-hidden="true">{!! $i[$icon] !!}</span><p>{{ $t("land.pair.$key") }}</p></li>
                    @endforeach
                </ul>
                <a href="/pair" class="lp-btn lp-btn-sun">{{ $t('land.pair.cta') }}{!! $i['PiArrowRightBold'] !!}</a>
            </div>
            {{-- The same lesson, live, on the board and on a phone: what is drawn on one appears on the other. --}}
            <div class="lp-mirror" aria-hidden="true" dir="ltr">
                <div class="lp-mirror-board">
                    <div class="lp-mirror-screen">
                        <div class="lp-mirror-note">7 × 8 = 56</div>
                        <div class="lp-mirror-timer">{!! $i['PiHourglassMediumDuotone'] !!}<span data-timer>04:32</span></div>
                        <svg viewBox="0 0 320 90" fill="none"><path pathLength="1" d="M14 62c26-52 52-56 70-20s42 26 60-8 46-38 70-12 40 22 92-8" /></svg>
                        <img class="lp-mirror-star" src="{{ $data['sticker'] }}" alt="">
                    </div>
                    <span class="lp-panel-mark"></span>
                    <span class="lp-panel-led"></span>
                </div>
                <div class="lp-mirror-link"><i></i><i></i><i></i>{!! $i['PiDevicesDuotone'] !!}<i></i><i></i><i></i></div>
                <div class="lp-mirror-phone">
                    <span class="lp-mirror-island"></span>
                    <div class="lp-mirror-screen">
                        <div class="lp-mirror-note">7 × 8 = 56</div>
                        <div class="lp-mirror-timer">{!! $i['PiHourglassMediumDuotone'] !!}<span data-timer>04:32</span></div>
                        <svg viewBox="0 0 320 90" fill="none"><path pathLength="1" d="M14 62c26-52 52-56 70-20s42 26 60-8 46-38 70-12 40 22 92-8" /></svg>
                        <img class="lp-mirror-star" src="{{ $data['sticker'] }}" alt="">
                    </div>
                </div>
                <div class="lp-mirror-qr">{!! $i['PiQrCodeDuotone'] !!}</div>
            </div>
        </div>
    </section>

        @php
            // The same rules as the script below and the app (Pricing::final and ::unit).
            $money = fn (float $amount) => \App\Code\Services\Pricing::format($amount, $lang);
            $pro = $pricing['pro'];
            $year = \App\Code\Services\Pricing::final($pro['yearly'], $pro['discount']);
            $month = \App\Code\Services\Pricing::final($pro['monthly'], $pro['discount']);
            $saving = (int) round((1 - $year / ($month * 12)) * 100);
            // Whole months a year gives away (the same rule as freeMonths in pricing.js); "2 months free" is what is said from two on.
            $free = $month > 0 ? (int) floor(12 - $year / $month + 1e-9) : 0;
            // Only the periods the admin sells are shown.
            $byYear = in_array('yearly', $pricing['periods'], true);
            $both = count($pricing['periods']) > 1;
            $corp = $pricing['corporate'];
            $users = max($corp['min_users'], min(10, $corp['max_users']));
            $unit = \App\Code\Services\Pricing::final(\App\Code\Services\Pricing::unit($corp['tiers'], $users), $corp['discount']);
            $off = (int) round((1 - $unit / $corp['tiers'][0]['price']) * 100);
            $priceWords = ['free' => $t('price.monthsFree'), 'ref' => $t('price.monthlyRef'), 'off' => $t('price.off'), 'until' => $t('price.until'), 'month' => $t('price.orMonthly'), 'save' => $t('price.save'), 'perYear' => $t('price.perYear'), 'perMonth' => $t('price.perMonth')];
            // A day as the page's language writes it.
            $dayName = fn (string $day) => class_exists(\IntlDateFormatter::class)
                ? (new \IntlDateFormatter($lang, \IntlDateFormatter::MEDIUM, \IntlDateFormatter::NONE, 'UTC'))->format(new \DateTime($day . ' 12:00', new \DateTimeZone('UTC'))) : $day;
        @endphp
    @if ($closed = $pricing['closed'])
    {{-- The packages are closed in the panel: everything is free, and no price is on the page. --}}
    <section id="plans" class="lp-band" aria-labelledby="about-plans">
        <div class="lp-wrap">
            <div class="lp-head"><h2 id="about-plans">{{ $t('plans.allFree') }}</h2></div>
            <div class="ab-plans" data-one="" data-reveal>
                <div class="ab-plan">
                    <h3 class="ab-plan-name" data-free>{{ $t('acct.free') }}</h3>
                    <div class="pro-price">
                        @if ($closed['until'])<p class="price-off">{{ $t('price.until', ['date' => $dayName($closed['until'])]) }}</p>@endif
                        <p class="pf-muted">{{ $t('plans.allFreeLead') }}</p>
                    </div>
                    <ul class="ab-plan-list">
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('plans.free1', ['n' => $count]) }}</li>
                        @foreach (['plans.free2', 'plans.proKeep', 'pro.f7', 'pro.f6', 'pro.f5', 'pro.f4'] as $line)
                        <li>{!! $i['PiCheckBold'] !!}{{ $t($line) }}</li>
                        @endforeach
                    </ul>
                    <a href="/register" class="hero-button mt-auto w-full" data-guest>{{ $t('auth.register') }}</a>
                    <a href="/board" class="hero-button mt-auto w-full" data-member hidden>{{ $t('about.openBoard') }}</a>
                </div>
            </div>
        </div>
    </section>
    @else
    <section id="plans" class="lp-band" aria-labelledby="about-plans">
        <div class="lp-wrap">
            <div class="lp-head"><h2 id="about-plans">{{ $t('plans.title') }}</h2></div>
            <div class="ab-plans" data-reveal>
                <div class="ab-plan">
                    <h3 class="ab-plan-name" data-free>{{ $t('acct.free') }}</h3>
                    <div class="pro-price"><p class="pro-price-main"><span>{{ $t('price.forever') }}</span></p></div>
                    <ul class="ab-plan-list">
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('plans.free1', ['n' => $count]) }}</li>
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('plans.free2') }}</li>
                        @if ($limits)
                        <li data-muted="">{!! $i['PiCheckBold'] !!}{{ $t('plans.freeReset') }}</li>
                        <li data-muted="">{!! $i['PiCheckBold'] !!}{{ $t('plans.freeOne') }}</li>
                        <li><b>{!! $i['PiCheckBold'] !!}{{ $t('plans.freeTrial', ['n' => \App\Code\Services\Plan::TRIAL_DAYS]) }}</b></li>
                        @else
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('roster.plan') }}</li>
                        @endif
                    </ul>
                    <a href="/register" class="secondary-button mt-auto w-full" data-guest>{{ $t('auth.register') }}</a>
                    <a href="/board" class="secondary-button mt-auto w-full" data-member hidden>{{ $t('about.openBoard') }}</a>
                </div>
                <div class="ab-plan" data-pro="">
                    <h3 class="ab-plan-name">{!! $i['PiCrownSimpleFill'] !!}{{ $t('acct.pro') }}</h3>
                    <div class="pro-price">
                        <p class="pro-price-main"><s class="price-old" data-pro-old @if (!$pro['discount']) hidden @endif>{{ $money($pro[$byYear ? 'yearly' : 'monthly']) }}</s><b data-pro-year>{{ $money($byYear ? $year : $month) }}</b><span data-pro-per>{{ $t($byYear ? 'price.perYear' : 'price.perMonth') }}</span></p>
                        <p class="price-off" data-pro-off @if (!$pro['discount']) hidden @endif>@if ($pro['discount']){{ $t('price.off', ['n' => $pro['discount']['percent']]) }} · {{ $t('price.until', ['date' => $pro['discount']['until']]) }}@endif</p>
                        <p class="pro-price-alt" data-pro-alt @if (!$byYear) hidden @endif><span data-pro-month>{{ $t($both ? 'price.orMonthly' : 'price.monthlyRef', ['price' => $money($month)]) }}</span><span class="pro-price-save" data-pro-save @if ($free < 2 && $saving <= 0) hidden @endif>{{ $free >= 2 ? $t('price.monthsFree', ['n' => 2]) : $t('price.save', ['n' => $saving]) }}</span></p>
                    </div>
                    <ul class="ab-plan-list">
                        <li>{!! $i['PiCheckBold'] !!}{{ $t('plans.proKeep') }}</li>
                        @if ($limits)<li>{!! $i['PiCheckBold'] !!}{{ $t('pro.f7') }}</li>@endif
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
                        <li>{!! $i['PiCheckBold'] !!}<a href="/api-docs{{ $lang === 'tr' ? '?lang=tr' : '' }}" class="font-semibold underline underline-offset-2">REST API</a></li>
                    </ul>
                    <a href="/checkout?plan=corporate&users={{ $users }}" class="secondary-button mt-auto w-full" data-corp-buy>{{ $t('plans.corpBuy') }}</a>
                </div>
            </div>
        </div>
    </section>

    @endif

    <section id="updates" class="lp-band lp-band-tint" aria-labelledby="about-updates">
        {{-- The newest release large on one side; the ones before it down a timeline on the other. --}}
        <div class="lp-wrap lp-news" data-reveal>
            <div class="lp-news-main">
                <div class="lp-head">
                    <h2 id="about-updates">{{ $t('updates.title') }}</h2>
                    <p>{{ $t('updates.lead') }}</p>
                </div>
                @php $latest = $data['updates'][0]; @endphp
                <article class="lp-news-latest">
                    <p class="lp-news-meta">
                        <time datetime="{{ $latest['id'] }}">{{ $page['dates'][$latest['id']] }}</time>
                        <span class="lp-news-badge">{{ $t('updates.new') }}</span>
                    </p>
                    <h3>{{ $t("updates.{$latest['id']}.title") }}</h3>
                    <ul class="lp-news-items">
                        @foreach ($latest['items'] as $item)
                        <li><span aria-hidden="true">{!! $item['icon'] !!}</span><p>{{ $t("updates.{$latest['id']}.{$item['id']}") }}</p></li>
                        @endforeach
                    </ul>
                </article>
            </div>
            <div class="lp-news-side">
                <ol class="lp-news-past">
                    @foreach (array_slice($data['updates'], 1) as $release)
                    <li style="--i: {{ $loop->index }}">
                        <time datetime="{{ $release['id'] }}">{{ $page['dates'][$release['id']] }}</time>
                        <h3>{{ $t("updates.{$release['id']}.title") }}</h3>
                        <ul class="lp-news-items">
                            @foreach ($release['items'] as $item)
                            <li @if ($loop->index >= 2) data-older @endif><span aria-hidden="true">{!! $item['icon'] !!}</span><p>{{ $t("updates.{$release['id']}.{$item['id']}") }}</p></li>
                            @endforeach
                        </ul>
                    </li>
                    @endforeach
                </ol>
                <button type="button" class="secondary-button lp-news-more" aria-expanded="false" data-more
                    data-more-text="{{ $t('updates.more') }}" data-less-text="{{ $t('updates.showLess') }}" hidden>
                    <span>{{ $t('updates.more') }}</span>{!! $i['PiCaretDownBold'] !!}
                </button>
            </div>
        </div>
    </section>

    @include('seo.contact')

    <section class="lp-band lp-final" aria-labelledby="lp-final">
        <div class="lp-wrap lp-final-inner" data-reveal>
            <h2 id="lp-final">{{ $t('land.finalTitle') }}
                <svg class="lp-final-line" viewBox="0 0 600 40" preserveAspectRatio="none" fill="none" aria-hidden="true"><path pathLength="1" d="M6 24c90-14 170-16 260-10s180 14 328-4" /></svg>
            </h2>
            <p>{{ $t('land.finalText') }}</p>
            <a href="/board" class="lp-btn lp-btn-ink">{{ $t('about.openBoard') }}{!! $i['PiArrowRightBold'] !!}</a>
            <div class="store-badges lp-stores">
                @foreach ([['google-play', 'Google Play'], ['app-store', 'App Store']] as [$logo, $name])
                <span class="store-badge" data-soon role="img" aria-label="{{ $name }}: {{ $t('land.store.soon') }}"><img src="/stores/{{ $logo }}.svg" alt=""><span><small>{{ $t('land.store.soon') }}</small><b>{{ $name }}</b></span></span>
                @endforeach
            </div>
        </div>
    </section>

    <footer class="lp-footer">
        <div class="lp-wrap lp-footer-row">
            <div class="lp-footer-about">
                <span class="lp-brand">@include('seo.logo', ['size' => 'h-7 w-7'])<span>TeacherTooly</span></span>
                <p id="about-contact" class="lp-footer-contact">
                    {!! $i['PiEnvelopeSimpleDuotone'] !!}<span>{{ $t('about.contactTitle') }}</span>
                    <a href="mailto:{{ config('seo.contact_email') }}">{{ config('seo.contact_email') }}</a>
                </p>
            </div>
            <nav class="lp-footer-links">
                <a href="/tools{{ $query }}">{{ $t('land.navTools') }}</a>
                <a href="/api-docs{{ $lang === 'tr' ? '?lang=tr' : '' }}">REST API</a>
                <a href="/licenses">{{ $t('licenses.title') }}</a>
                <a href="/privacy">{{ $t('privacy.link') }}</a>
            </nav>
        </div>
        <div class="lp-wrap"><p class="lp-copyright" dir="ltr">&copy; 2026 Nokta Parantez</p></div>
    </footer>
</article>
<script>
    (function () {
        var read = function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } };
        var save = function (key, value) { try { localStorage.setItem(key, value); } catch (e) {} };
        var all = function (selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); };

        // Each marked block plays its small entrance once, the first time it comes into view.
        if ('IntersectionObserver' in window) {
            document.documentElement.classList.add('lp-js');
            var seen = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    entry.target.setAttribute('data-shown', '');
                    seen.unobserve(entry.target);
                });
            }, { threshold: 0.2 });
            all('[data-reveal]').forEach(function (block) { seen.observe(block); });
        }

        // The timers on the pictured boards count down together, and start over at zero.
        var clocks = all('[data-timer]');
        var left = 4 * 60 + 32;
        if (clocks.length && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
            setInterval(function () {
                left = left > 0 ? left - 1 : 5 * 60;
                var text = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
                clocks.forEach(function (clock) { clock.textContent = text; });
            }, 1000);
        }

        // Reading this page counts as having seen what's new.
        save('ftt-seen-update', @json($data['updates'][0]['id']));

        // The language menu: remember the choice, and close it on a click elsewhere or Escape.
        var picker = document.querySelector('[data-language]');
        picker.addEventListener('click', function (event) {
            var link = event.target.closest('a[data-lang]');
            if (link) save('ftt-language', link.dataset.lang);
        });
        document.addEventListener('click', function (event) {
            if (picker.open && !picker.contains(event.target)) picker.open = false;
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && picker.open) {
                picker.open = false;
                picker.querySelector('summary').focus();
            }
        });

        var user = null;
        try { if (read('ftt-token')) user = JSON.parse(read('ftt-user')); } catch (e) {}
        if (user) {
            all('[data-guest]').forEach(function (e) { e.hidden = true; });
            all('[data-member]').forEach(function (e) { e.hidden = false; });
            document.querySelector('[data-name]').textContent = user.name || user.email;
            var offer = document.querySelector(user.plan === 'pro' ? '[data-have]' : '[data-upgrade]');
            if (offer) offer.hidden = false;
        }

        // The tool groups are tabs: one group at a time, the first one to begin with.
        // Without the script every group is on the page.
        var kinds = document.querySelector('[data-kinds]');
        var pick = function (only) {
            all('[data-kind]').forEach(function (e) { e.setAttribute('aria-pressed', String(e.dataset.kind === only)); });
            all('[data-group]').forEach(function (e) { e.hidden = e.dataset.group !== only; });
        };
        kinds.hidden = false;
        pick(document.querySelector('[data-kind]').dataset.kind);
        kinds.addEventListener('click', function (event) {
            var pressed = event.target.closest('button');
            if (pressed) pick(pressed.dataset.kind);
        });
        // A link to one group of the list opens its tab.
        all('[data-open-kind]').forEach(function (e) {
            e.addEventListener('click', function () { pick(e.dataset.openKind); });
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

        @unless ($pricing['closed'])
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
                var free = month > 0 ? Math.floor(12 - year / month + 1e-9) : 0;
                var byYear = pricing.periods.indexOf('yearly') > -1;
                show(one('pro-old'), pro.discount ? money(byYear ? pro.yearly : pro.monthly) : '');
                one('pro-year').textContent = money(byYear ? year : month);
                one('pro-per').textContent = byYear ? words.perYear : words.perMonth;
                one('pro-alt').hidden = !byYear;
                show(one('pro-off'), pro.discount ? fill(words.off, { n: pro.discount.percent }) + ' · ' + fill(words.until, { date: day(pro.discount.until) }) : '');
                one('pro-month').textContent = fill(pricing.periods.length > 1 ? words.month : words.ref, { price: money(month) });
                show(one('pro-save'), free >= 2 ? fill(words.free, { n: 2 }) : saving > 0 ? fill(words.save, { n: saving }) : '');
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
        @endunless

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
