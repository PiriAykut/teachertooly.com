{{-- The foot of the tool pages, and the language menu's few lines of script. --}}
<footer class="lp-footer">
    <div class="lp-wrap lp-footer-row">
        <span class="lp-brand">@include('seo.logo', ['size' => 'h-7 w-7'])<span>TeacherTooly</span></span>
        <a href="/tools{{ $query }}">{{ $t('seo.allTools') }}</a>
        <a href="/{{ $query }}">{{ $t('about.metaTitle') }}</a>
        <a href="/licenses">{{ $t('licenses.title') }}</a>
        <a href="/privacy">{{ $t('privacy.link') }}</a>
    </div>
</footer>
<script>
    (function () {
        // The language menu: remember the choice, and close it on a click elsewhere or Escape.
        var picker = document.querySelector('[data-language]');
        picker.addEventListener('click', function (event) {
            var link = event.target.closest('a[data-lang]');
            if (link) { try { localStorage.setItem('ftt-language', link.dataset.lang); } catch (e) {} }
        });
        document.addEventListener('click', function (event) {
            if (picker.open && !picker.contains(event.target)) picker.open = false;
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && picker.open) { picker.open = false; picker.querySelector('summary').focus(); }
        });
    })();
</script>
