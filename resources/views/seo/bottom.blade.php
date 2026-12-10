{{-- The foot of the tool pages, and the language menu's few lines of script. --}}
<footer class="lp-footer">
    <div class="lp-wrap lp-footer-row">
        <div class="lp-footer-about">
            <span class="lp-brand">@include('seo.logo', ['size' => 'h-7 w-7'])<span>TeacherTooly</span></span>
            <a href="/{{ $query }}">{{ $t('about.metaTitle') }}</a>
        </div>
        <nav class="lp-footer-links">
            <a href="/tools{{ $query }}">{{ $t('seo.allTools') }}</a>
            <a href="/api-docs{{ $lang === 'tr' ? '?lang=tr' : '' }}">REST API</a>
            <a href="/licenses">{{ $t('licenses.title') }}</a>
            <a href="/privacy">{{ $t('privacy.link') }}</a>
        </nav>
    </div>
    <div class="lp-wrap"><p class="lp-copyright" dir="ltr">&copy; 2026 Nokta Parantez</p></div>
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
