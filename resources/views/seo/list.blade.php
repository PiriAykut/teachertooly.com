{{-- The tools of each group as cards: icon, name, what it does; each leads to the tool's page. --}}
@foreach ($groups as $group)
    @php $look = $looks["group:{$group['id']}"]; @endphp
    <section id="{{ $group['id'] }}" class="tp-group" style="--hue: {{ $look['hue'] }}" aria-labelledby="tp-{{ $group['id'] }}">
        <div class="tp-group-head">
            <span class="lp-kit-badge" aria-hidden="true">{!! $look['icon'] !!}</span>
            <h2 id="tp-{{ $group['id'] }}">{{ $group['name'] }}</h2>
            <span class="lp-kit-count">{{ count($group['tools']) }}</span>
        </div>
        <ul class="lp-kit-tools">
            @foreach ($group['tools'] as $item)
            <li>
                <a href="/tools/{{ $item['slug'] }}{{ $query ?? '' }}">
                    <span aria-hidden="true">{!! $looks[$item['id']]['icon'] ?? '' !!}</span>
                    <b>{{ $item['name'] }}</b>
                    <small>{{ $item['description'] }}</small>
                </a>
            </li>
            @endforeach
        </ul>
    </section>
@endforeach
