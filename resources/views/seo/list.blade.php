@foreach ($groups as $group)
    <h2>{{ $group['name'] }}</h2>
    <ul>
        @foreach ($group['tools'] as $item)
            <li><a href="/tools/{{ $item['slug'] }}{{ $query ?? '' }}">{{ $item['name'] }}</a>: {{ $item['description'] }}</li>
        @endforeach
    </ul>
@endforeach
