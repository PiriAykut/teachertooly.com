<?php

namespace App\Code\Repositories;

use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\Tools;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

// The admin panel's analyses and tool definitions. A "use" is an `open` or `view` event;
// `close` events only carry how long a tool stayed open. Days and hours are those of the
// admin's time zone. One day is drawn by the hour, up to three months by the day, more by month.
trait AdminAnalyticsTrait
{
    use RangeTrait;

    // {from?, to?, audience?: all|guest|user, tool?, country?, user?}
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
        if ($user = (int) Read::get('user', 0)) {
            $query->where('usage_logs.user_id', $user);
        }
        if ($tool = Read::get('tool')) {
            $query->where('tool_code', $tool);
        }
        if ($country = Read::get('country')) {
            $query->where('usage_logs.country_code', $country);
        }

        return $query;
    }

    // Everything else that happened in the range, counted by the same hours, days or months, and
    // the newest of it one by one. Of the filters only the dates and the account apply.
    private function activity(): array
    {
        $range = $this->range();
        $bucket = $this->bucket();
        $user = (int) Read::get('user', 0);
        // Raw SQL does not get the table prefix by itself.
        $prefix = DB::getTablePrefix();
        $sources = [
            'signups' => DB::table('users')->when($user, fn ($q) => $q->where('users.id', $user))
                ->select('users.create_date as at', 'users.email as who', 'users.name as what'),
            'messages' => DB::table('contact_messages')->when($user, fn ($q) => $q->where('contact_messages.user_id', $user))
                ->select('contact_messages.create_date as at', 'contact_messages.email as who', 'contact_messages.subject as what'),
            'replies' => DB::table('contact_replies')
                ->join('contact_messages', 'contact_messages.id', '=', 'contact_replies.message_id')
                ->leftJoin('users', 'users.id', '=', 'contact_replies.user_id')
                ->when($user, fn ($q) => $q->where('contact_messages.user_id', $user))
                ->select('contact_replies.create_date as at', 'users.email as who', 'contact_messages.email as what'),
            'licenses' => DB::table('licenses')->join('users', 'users.id', '=', 'licenses.user_id')
                ->when($user, fn ($q) => $q->where('licenses.user_id', $user))
                ->select('licenses.create_date as at', 'users.email as who', 'licenses.source as what'),
            'pairings' => DB::table('pair_devices')->leftJoin('users', 'users.id', '=', 'pair_devices.user_id')
                ->where('pair_devices.is_owner', false)
                ->when($user, fn ($q) => $q->where('pair_devices.user_id', $user))
                ->select('pair_devices.create_date as at', 'users.email as who', DB::raw("coalesce({$prefix}pair_devices.device_name, {$prefix}pair_devices.title) as what")),
        ];
        $tables = ['signups' => 'users', 'messages' => 'contact_messages', 'replies' => 'contact_replies', 'licenses' => 'licenses', 'pairings' => 'pair_devices'];

        $series = [];
        $feed = [];
        foreach ($sources as $type => $query) {
            $column = $tables[$type] . '.create_date';
            $query->whereBetween($column, $range);
            $when = str_replace('create_date', $prefix . $column, $bucket);
            foreach ((clone $query)->select(DB::raw("$when as bucket"), DB::raw('count(*) as total'))->groupByRaw($when)->get() as $row) {
                $series[$row->bucket][$type] = (int) $row->total;
            }
            foreach ($query->orderByDesc($column)->limit(40)->get() as $row) {
                $feed[] = ['type' => $type, 'at' => Carbon::parse($row->at, 'UTC')->toIso8601String(), 'who' => $row->who, 'what' => $row->what];
            }
        }
        usort($feed, fn (array $a, array $b) => strcmp($b['at'], $a['at']));

        return [
            'series' => collect($series)->map(fn (array $counts, $key) => ['bucket' => (string) $key] + $counts)->values()->all(),
            'totals' => collect(array_keys($sources))->mapWithKeys(fn (string $type) => [$type => array_sum(array_column($series, $type))])->all(),
            'feed' => array_slice($feed, 0, 40),
        ];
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
            $local = $this->localDate();
            $bucket = $this->bucket();
            $weekday = "(dayofweek($local) - 1)";
            $hour = "hour($local)";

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
                'unit' => $this->unit(),
                'series' => $this->logs()
                    ->selectRaw("$bucket as bucket, sum(case when user_id is null then 1 else 0 end) as guest, sum(case when user_id is null then 0 else 1 end) as member, count(distinct visitor_id) as visitors, " .
                        "sum(case when event = 'open' then 1 else 0 end) as uses, sum(case when event = 'view' then 1 else 0 end) as visits")
                    ->groupByRaw($bucket)->orderBy('bucket')->get(),
                'activity' => $this->activity(),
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

    // {from?, to?, tool?, country?, page?, export?}: the signed-in users of the range, the busiest
    // first, with how long they used the tools and how often each one. `tools` are the columns.
    public function api_user_tools(): ResultClass
    {
        try {
            if (!$this->filtersValid()) {
                return $this->fail('bad_request');
            }
            $uses = "sum(case when event = 'open' then 1 else 0 end) as uses";
            $seconds = "sum(case when event = 'close' then least(coalesce(duration, 0), " . AnalyticsClass::LONGEST_USE . ') else 0 end) as seconds';
            $logs = fn () => $this->logs(false)->whereNotNull('usage_logs.user_id')->whereIn('event', ['open', 'close'])->where('tool_code', '!=', 'visit');

            $page = $logs()->select('user_id')->selectRaw("$uses, $seconds")->groupBy('user_id')
                ->orderByDesc('uses')->orderByDesc('seconds')->orderBy('user_id')->paginate(Read::get('export') ? 5000 : 50);
            $ids = array_column($page->items(), 'user_id');
            $people = DB::table('users')->whereIn('id', $ids)->get(['id', 'name', 'email'])->keyBy('id');
            $cells = $logs()->whereIn('usage_logs.user_id', $ids)->select('user_id', 'tool_code')->selectRaw("$uses, $seconds")
                ->groupBy('user_id', 'tool_code')->get()->groupBy('user_id');
            $names = Tools::pluck('name', 'code');
            $tools = $logs()->select('tool_code')->selectRaw("$uses, $seconds")->groupBy('tool_code')->orderByDesc('uses')->orderBy('tool_code')->get();

            return $this->ok([
                'tools' => $tools->map(fn ($row) => ['code' => $row->tool_code, 'name' => $names[$row->tool_code] ?? $row->tool_code, 'uses' => (int) $row->uses, 'seconds' => (int) $row->seconds]),
                'users' => array_map(fn ($row) => [
                    'id' => (int) $row->user_id,
                    'name' => $people[$row->user_id]->name ?? null,
                    'email' => $people[$row->user_id]->email ?? null,
                    'uses' => (int) $row->uses,
                    'seconds' => (int) $row->seconds,
                    'tools' => (object) ($cells[$row->user_id] ?? collect())->mapWithKeys(fn ($cell) => [$cell->tool_code => ['uses' => (int) $cell->uses, 'seconds' => (int) $cell->seconds]])->all(),
                ], $page->items()),
                'page' => $page->currentPage(),
                'pages' => $page->lastPage(),
                'found' => $page->total(),
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_user_tools');
        }
    }

    // {unit: day|month|year, from?, to?}: accounts made, by day, month or year and by where
    // they were made, with the countries and cities they came from.
    public function api_members(): ResultClass
    {
        try {
            $unit = Read::get('unit', 'day');
            if (!in_array($unit, ['day', 'month', 'year'], true)) {
                return $this->fail('bad_request');
            }
            $local = $this->localDate();
            $bucket = match ($unit) {
                'day' => "date($local)",
                'month' => "date_format($local, '%Y-%m')",
                default => "date_format($local, '%Y')",
            };
            $users = fn () => DB::table('users')->whereBetween('create_date', $this->range());
            $platforms = ['web', 'android', 'ios', 'admin'];
            $series = $users()->selectRaw("$bucket as bucket, coalesce(signup_platform, 'unknown') as platform, count(*) as total")
                ->groupByRaw("$bucket, coalesce(signup_platform, 'unknown')")->orderBy('bucket')->get()
                ->groupBy('bucket')->map(function ($rows, $key) {
                    $row = ['bucket' => $key, 'total' => (int) $rows->sum('total')];
                    foreach ($rows as $found) {
                        $row[$found->platform] = (int) $found->total;
                    }

                    return $row;
                })->values();

            return $this->ok([
                'unit' => $unit,
                'platforms' => $platforms,
                'series' => $series,
                'totals' => $users()->selectRaw("coalesce(signup_platform, 'unknown') as platform, count(*) as total")->groupByRaw("coalesce(signup_platform, 'unknown')")->pluck('total', 'platform'),
                'countries' => $users()->whereNotNull('country_code')->selectRaw('country_code, count(*) as total')->groupBy('country_code')->orderByDesc('total')->limit(20)->get(),
                'cities' => $users()->whereNotNull('city')->selectRaw('city, country_code, count(*) as total')->groupBy('city', 'country_code')->orderByDesc('total')->limit(20)->get(),
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_members');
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
