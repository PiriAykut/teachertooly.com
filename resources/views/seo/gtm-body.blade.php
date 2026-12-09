@if (app()->isProduction() && config('seo.gtm'))
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id={{ config('seo.gtm') }}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
@endif
