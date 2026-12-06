<?php

namespace App\Code\Repositories;

use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\Tools;
use App\Code\Services\ClientTime;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

// The admin panel's analyses and tool definitions. A "use" is an `open` or `view` event;
// `close` events only carry how long a tool stayed open. Days and hours are those of the
// admin's time zone.
trait AdminAnalyticsTrait
{
    // {from?, to?, audience?: all|guest|user, tool?, country?}
    private function logs(bool $uses = true)
    {
        $query = DB::table('usage_logs')->whereBetween('usage_logs.create_date', $this->range());
        if ($uses) {
            $query->whereIn('event', ['open', 'view']);
        }
        match (Read::get('audience')) {
            'guest' => $query->whereNull('usage_logs.user_id'),
            'user' => $query->whereNotNull('usage_logs.user_id'),
            default => null,
        };
        if ($tool = Read::get('tool')) {
            $query->where('tool_code', $tool);
        }
        if ($country = Read::get('country')) {
            $query->where('usage_logs.country_code', $country);
        }

        return $query;
    }

    // The asked days, from the first moment to the last, as UTC times.
    private function range(): array
    {
        $zone = ClientTime::zone();

        return [
            Carbon::parse(Read::get('from', now($zone)->subDays(29)->toDateString()), $zone)->startOfDay()->utc(),
            Carbon::parse(Read::get('to', now($zone)->toDateString()), $zone)->endOfDay()->utc(),
        ];
    }

    // SQL for create_date on the admin's clock. The offsets come from PHP, so the database
    // needs no time zone tables, and summer time changes inside the range are kept.
    private function localDate(): string
    {
        [$from, $to] = $this->range();
        $changes = (new \DateTimeZone(ClientTime::zone()))->getTransitions($from->getTimestamp(), max($from->getTimestamp(), $to->getTimestamp())) ?: [['offset' => 0]];
        $minutes = (string) intdiv($changes[0]['offset'], 60);
        if (count($changes) > 1) {
            $cases = '';
            foreach (array_reverse(array_slice($changes, 1)) as $change) {
                $cases .= " when create_date >= '" . gmdate('Y-m-d H:i:s', $change['ts']) . "' then " . intdiv($change['offset'], 60);
            }
            $minutes = "(case$cases else $minutes end)";
        }

        return DB::getDriverName() === 'sqlite'
            ? "datetime(create_date, $minutes || ' minutes')"
            : "date_add(create_date, interval $minutes minute)";
    }

    private function filtersValid(): bool
    {
        return Validator::make(request()->all(), [
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ])->passes();
    }

    // Uses grouped by one or more columns, split into visitors with and without an account.
    private function grouped(array $columns, int $limit = 15)
    {
        return $this->logs()
            ->select($columns)
            ->selectRaw('count(*) as uses, count(distinct visitor_id) as visitors, sum(case when user_id is null then 1 else 0 end) as guest, sum(case when user_id is null then 0 else 1 end) as member')
            ->groupBy($columns)->orderByDesc('uses')->limit($limit)->get();
    }

    public function api_dashboard(): ResultClass
    {
        try {
            if (!$this->filtersValid()) {
                return $this->fail('bad_request');
            }
            $sqlite = DB::getDriverName() === 'sqlite';
            $local = $this->localDate();
            $weekday = $sqlite ? "cast(strftime('%w', $local) as integer)" : "(dayofweek($local) - 1)";
            $hour = $sqlite ? "cast(strftime('%H', $local) as integer)" : "hour($local)";

            $totals = $this->logs()->selectRaw("sum(case when event = 'open' then 1 else 0 end) as uses, sum(case when event = 'view' then 1 else 0 end) as visits, " . 'count(distinct visitor_id) as visitors, count(distinct session_id) as sessions, count(distinct user_id) as members')->first();
            $guests = $this->logs()->whereNull('usage_logs.user_id')->distinct()->count('visitor_id');
            $returning = $this->logs()->select('visitor_id')->groupBy('visitor_id')->havingRaw("count(distinct date($local)) > 1");
            $names = Tools::pluck('name', 'code');

            return $this->ok([
                'totals' => [
                    'uses' => (int) $totals->uses,
                    'visits' => (int) $totals->visits,
                    'visitors' => (int) $totals->visitors,
                    'sessions' => (int) $totals->sessions,
                    'members' => (int) $totals->members,
                    'guests' => $guests,
                    'returning' => DB::query()->fromSub($returning, 'r')->count(),
                    'avg_duration' => (int) round((float) $this->logs(false)->where('event', 'close')->avg('duration')),
                    'online' => DB::table('usage_logs')->where('create_date', '>=', now()->subMinutes(5))->distinct()->count('visitor_id'),
                ],
                'daily' => $this->logs()
                    ->selectRaw("date($local) as day, sum(case when user_id is null then 1 else 0 end) as guest, sum(case when user_id is null then 0 else 1 end) as member, count(distinct visitor_id) as visitors")
                    ->groupByRaw("date($local)")->orderBy('day')->get(),
                'tools' => $this->grouped(['tool_code'], 40)->where('tool_code', '!=', 'visit')->values()->map(function ($row) use ($names) {
                    $row->name = $names[$row->tool_code] ?? $row->tool_code;

                    return $row;
                }),
                'durations' => $this->logs(false)->where('event', 'close')->select('tool_code')->selectRaw('avg(duration) as seconds')->groupBy('tool_code')->pluck('seconds', 'tool_code'),
                'countries' => $this->grouped(['country_code'], 30),
                'cities' => $this->grouped(['country_code', 'city'], 30),
                'devices' => $this->grouped(['device']),
                'browsers' => $this->grouped(['browser']),
                'systems' => $this->grouped(['os']),
                'languages' => $this->grouped(['langcode']),
                'referrers' => $this->grouped(['referrer']),
                'hours' => $this->logs()->selectRaw("$weekday as weekday, $hour as hour, count(*) as uses")->groupByRaw("$weekday, $hour")->get(),
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_dashboard');
        }
    }

    // {from?, to?, audience?, tool?, country?, search?, page?, export?}: the single events.
    public function api_logs(): ResultClass
    {
        try {
            if (!$this->filtersValid()) {
                return $this->fail('bad_request');
            }
            $query = $this->logs(false)
                ->leftJoin('users', 'users.id', '=', 'usage_logs.user_id')
                ->select('usage_logs.id', 'usage_logs.create_date', 'tool_code', 'event', 'duration', 'users.email', 'visitor_id', 'ip', 'usage_logs.country_code', 'usage_logs.city', 'geo_source', 'device', 'browser', 'os', 'usage_logs.langcode')
                ->orderByDesc('usage_logs.create_date')->orderByDesc('usage_logs.id');
            if ($search = (string) Read::get('search', '')) {
                $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search) . '%';
                $query->where(fn ($q) => $q->where('ip', 'like', $like)->orWhere('users.email', 'like', $like)->orWhere('visitor_id', 'like', $like));
            }
            if (Read::get('export')) {
                return $this->ok(['logs' => $query->limit(5000)->get()]);
            }
            $page = $query->paginate(50);

            return $this->ok(['logs' => $page->items(), 'page' => $page->currentPage(), 'pages' => $page->lastPage(), 'found' => $page->total()]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_logs');
        }
    }

    public function api_tools(): ResultClass
    {
        try {
            $uses = DB::table('usage_logs')->whereIn('event', ['open', 'view'])
                ->select('tool_code')->selectRaw('count(*) as uses, max(create_date) as last_used')
                ->groupBy('tool_code')->get()->keyBy('tool_code');

            return $this->ok(['tools' => Tools::orderBy('code')->get()->map(fn (Tools $tool) => [
                'id' => $tool->id,
                'code' => $tool->code,
                'name' => $tool->name,
                'category' => $tool->category,
                'description' => $tool->description,
                'status' => $tool->status,
                'auto_created' => $tool->auto_created,
                'uses' => (int) ($uses[$tool->code]->uses ?? 0),
                'last_used' => $uses[$tool->code]->last_used ?? null,
            ])]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_tools');
        }
    }

    // {id?, code, name, category?, description?, status?}
    public function api_tool_save(): ResultClass
    {
        try {
            $validator = Validator::make(request()->all(), [
                'code' => ['required', 'string', 'regex:' . Tools::CODE],
                'name' => ['required', 'string', 'max:120'],
                'category' => ['nullable', 'string', 'max:60'],
                'description' => ['nullable', 'string', 'max:500'],
                'status' => ['nullable', 'in:0,1'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $id = (int) Read::get('id', 0);
            $tool = $id ? Tools::find($id) : new Tools(['create_date' => now()]);
            if (!$tool) {
                return $this->fail('not_found');
            }
            if (Tools::where('code', Read::get('code'))->where('id', '!=', $id)->exists()) {
                return $this->fail('code_taken');
            }
            // The code of a tool in use is what its logs are tied to.
            if (!$tool->exists) {
                $tool->code = Read::get('code');
            }
            $tool->fill([
                'name' => Read::get('name'),
                'category' => Read::get('category'),
                'description' => Read::get('description'),
                'status' => (int) Read::get('status', 1),
                'auto_created' => false,
                'update_date' => now(),
            ])->save();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_tool_save');
        }
    }

    // {id}: the definition only; the logs stay.
    public function api_tool_delete(): ResultClass
    {
        try {
            Tools::where('id', (int) Read::get('id', 0))->delete();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_tool_delete');
        }
    }
}
