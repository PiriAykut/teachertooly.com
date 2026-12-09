{{-- The contact form of the landing page. It is sent to POST /api/contact/send; `website` is
     a field people never see, filled only by robots. --}}
<section id="contact" class="lp-band" aria-labelledby="lp-contact">
<div class="lp-wrap lp-contact" data-reveal>
    <div class="lp-contact-side">
        <div class="lp-head">
            <h2 id="lp-contact">{{ $t('land.contact.title') }}</h2>
            <p>{{ $t('land.contact.lead') }}</p>
        </div>
        {{-- The address, for those who would rather write from their own mail. --}}
        <a class="lp-mail" href="mailto:{{ config('seo.contact_email') }}">
            <span aria-hidden="true">{!! $data['icons']['PiEnvelopeSimpleDuotone'] !!}</span>
            <span><small>{{ $t('land.contact.email') }}</small><b dir="ltr">{{ config('seo.contact_email') }}</b></span>
        </a>
        {{-- A note stuck on the board, and a paper plane on its way to the letter. --}}
        <div class="lp-contact-art" aria-hidden="true">
            <p class="lp-idea">{{ $t('about.contactTitle') }}</p>
            <svg class="lp-trail" viewBox="0 0 300 120" fill="none" preserveAspectRatio="none"><path pathLength="1" d="M6 96c40 10 74-6 82-34s-22-44-36-22 12 52 62 46 96-34 180-72" /></svg>
            <span class="lp-plane">{!! $data['icons']['PiPaperPlaneTiltDuotone'] !!}</span>
        </div>
    </div>
    <form class="lp-form grid gap-3" data-contact
        data-sent="{{ $t('land.contact.sent') }}" data-failed="{{ $t('land.contact.failed') }}"
        data-invalid="{{ $t('land.contact.invalid') }}" data-many="{{ $t('land.contact.many') }}">
        <div class="lp-letter-head" aria-hidden="true">
            <p><b>TeacherTooly</b><span dir="ltr">{{ config('seo.contact_email') }}</span></p>
            <span class="lp-stamp">@include('seo.logo', ['size' => 'lp-stamp-logo'])</span>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
            <label class="grid gap-1">
                <span class="field-label">{{ $t('land.contact.name') }}</span>
                <input class="tool-input w-full" name="name" required maxlength="80" autocomplete="name">
            </label>
            <label class="grid gap-1">
                <span class="field-label">{{ $t('land.contact.email') }}</span>
                <input class="tool-input w-full" type="email" name="email" required maxlength="190" autocomplete="email" dir="ltr">
            </label>
        </div>
        <label class="grid gap-1">
            <span class="field-label">{{ $t('land.contact.subject') }}</span>
            <input class="tool-input w-full" name="subject" required maxlength="150">
        </label>
        <label class="grid gap-1">
            <span class="field-label">{{ $t('land.contact.message') }}</span>
            <textarea class="tool-input w-full py-2" name="message" required maxlength="5000" rows="6"></textarea>
        </label>
        <input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none">
        <p role="status" class="text-sm font-semibold" data-contact-status hidden></p>
        <button type="submit" class="primary-button lp-send">{{ $t('land.contact.send') }}{!! $data['icons']['PiPaperPlaneTiltDuotone'] !!}</button>
    </form>
</div>
</section>
<script>
    (function () {
        var form = document.querySelector('[data-contact]');
        var status = form.querySelector('[data-contact-status]');
        var button = form.querySelector('button');
        var say = function (text, ok) {
            status.textContent = text;
            status.hidden = false;
            status.style.color = ok ? '#15803d' : '#b91c1c';
        };
        form.addEventListener('submit', function (event) {
            event.preventDefault();
            var body = { locale: document.documentElement.lang };
            new FormData(form).forEach(function (value, name) { body[name] = value; });
            button.disabled = true;
            status.hidden = true;
            fetch('/api/contact/send', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
                .then(function (response) {
                    if (response.status === 429) return { status: false, message: 'too_many' };
                    return response.json();
                })
                .then(function (result) {
                    if (result.status) {
                        form.reset();
                        say(form.dataset.sent, true);
                    } else {
                        say(result.message === 'too_many' ? form.dataset.many : result.message === 'bad_request' || result.message === 'bad_email' ? form.dataset.invalid : form.dataset.failed, false);
                    }
                })
                .catch(function () { say(form.dataset.failed, false); })
                .then(function () { button.disabled = false; });
        });
    })();
</script>
