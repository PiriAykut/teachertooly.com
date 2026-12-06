{{-- Picks the page's language; the choice is also the app's. --}}
<p style="text-align: end">
    <select aria-label="{{ $t('land.language') }}" onchange="try { localStorage.setItem('ftt-language', this.value) } catch (e) {} location.href = location.pathname + '?lang=' + this.value">
        @foreach ($data['languages'] as $code => $other)
            <option value="{{ $code }}" @selected($code === $lang)>{{ $other['label'] }}</option>
        @endforeach
    </select>
</p>
