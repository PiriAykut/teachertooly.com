{{-- The contact form of the landing page. It is sent to POST /api/contact/send; `website` is
     a field people never see, filled only by robots. --}}
<section id="contact" aria-labelledby="lp-contact" class="lp-wrap scroll-mt-24 py-10">
    <div class="ab-heading lp-center"><h2 id="lp-contact">{{ $t('land.contact.title') }}</h2></div>
    <p class="lp-pair-lead">{{ $t('land.contact.lead') }}</p>
    <p class="mb-4 text-center"><a class="font-semibold text-brand-700 underline" dir="ltr" href="mailto:{{ config('seo.contact_email') }}">{{ config('seo.contact_email') }}</a></p>
    <form class="pf-card mx-auto grid max-w-xl gap-3" data-contact
        data-sent="{{ $t('land.contact.sent') }}" data-failed="{{ $t('land.contact.failed') }}"
        data-invalid="{{ $t('land.contact.invalid') }}" data-many="{{ $t('land.contact.many') }}">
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
        <button type="submit" class="primary-button">{{ $t('land.contact.send') }}</button>
    </form>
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
