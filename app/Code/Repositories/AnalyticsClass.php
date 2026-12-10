<?php

namespace App\Code\Repositories;

use App\Code\Services\ClientTime;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\AquariumDays;
use App\Models\AttendanceDays;
use App\Models\BadgeDays;
use App\Models\Classrooms;
use App\Models\LessonPlans;
use App\Models\ToolHistory;
use App\Models\Tools;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

// A teacher's own figures: how they used the tools, what happened in their classes, and the
// videos, pages and files they used. Everything here is only ever the signed-in account's.
class AnalyticsClass extends Base
{
    use RangeTrait;

    private const KINDS = ['youtube', 'spotify', 'web', 'link', 'qr', 'pdf', 'slides', 'word', 'excel', 'media', 'image'];
    // The newest of a teacher's history that is kept.
    private const MOST_HISTORY = 3000;
    // A tool left open overnight must not count as a night of teaching.
    private const LONGEST_USE = 14400;

    private function events(string $event, array $span)
    {
        return DB::table('usage_logs')->where('user_id', $this->user()->id)
            ->where('event', $event)->where('tool_code', '!=', 'visit')
            ->whereBetween('create_date', $span);
    }

    private function seconds(array $span): int
    {
        return (int) $this->events('close', $span)->sum(DB::raw('least(coalesce(duration, 0), ' . self::LONGEST_USE . ')'));
    }

    // The figures that are compared with the period before.
    private function totals(array $span): array
    {
        $local = $this->localDate($span);
        $row = $this->events('open', $span)
            ->selectRaw("count(*) as uses, count(distinct tool_code) as tools, count(distinct date($local)) as days")->first();

        return ['uses' => (int) $row->uses, 'tools' => (int) $row->tools, 'days' => (int) $row->days, 'seconds' => $this->seconds($span)];
    }

    // {from?, to?}
    public function api_summary(): ResultClass
    {
        try {
            if (!$this->filtersValid()) {
                return $this->fail('bad_request');
            }
            $span = $this->range();
            [$from, $to] = $span;
            $length = (int) abs($to->getTimestamp() - $from->getTimestamp()) + 1;
            // A period still going is compared with as much of the one before: ten days of this
            // month against ten days, not against all of the last one.
            $elapsed = max(0, min($to->getTimestamp(), now()->getTimestamp()) - $from->getTimestamp());
            $start = $from->copy()->subSeconds($length);
            $before = [$start, $start->copy()->addSeconds($elapsed)];
            $local = $this->localDate();
            $bucket = $this->bucket();

            $series = [];
            foreach ($this->events('open', $span)->selectRaw("$bucket as bucket, count(*) as uses")->groupByRaw($bucket)->get() as $row) {
                $series[(string) $row->bucket] = ['bucket' => (string) $row->bucket, 'uses' => (int) $row->uses, 'seconds' => 0];
            }
            $spent = 'sum(least(coalesce(duration, 0), ' . self::LONGEST_USE . ')) as seconds';
            foreach ($this->events('close', $span)->selectRaw("$bucket as bucket, $spent")->groupByRaw($bucket)->get() as $row) {
                $key = (string) $row->bucket;
                $series[$key] = ['bucket' => $key, 'uses' => $series[$key]['uses'] ?? 0, 'seconds' => (int) $row->seconds];
            }

            $durations = $this->events('close', $span)->selectRaw("tool_code, $spent")->groupBy('tool_code')->pluck('seconds', 'tool_code');
            $names = Tools::pluck('name', 'code');
            $tools = $this->events('open', $span)->selectRaw('tool_code, count(*) as uses, max(create_date) as last')
                ->groupBy('tool_code')->orderByDesc('uses')->limit(80)->get()
                ->map(fn ($row) => [
                    'code' => $row->tool_code,
                    'name' => $names[$row->tool_code] ?? $row->tool_code,
                    'uses' => (int) $row->uses,
                    'seconds' => (int) ($durations[$row->tool_code] ?? 0),
                    'last' => Carbon::parse($row->last, 'UTC')->toIso8601String(),
                ]);

            $weekday = "(dayofweek($local) - 1)";
            $hours = $this->events('open', $span)->selectRaw("$weekday as weekday, hour($local) as hour, count(*) as uses")
                ->groupByRaw("$weekday, hour($local)")->get()
                ->map(fn ($row) => ['weekday' => (int) $row->weekday, 'hour' => (int) $row->hour, 'uses' => (int) $row->uses]);

            $devices = $this->events('open', $span)->selectRaw('device, count(*) as uses')->groupBy('device')->orderByDesc('uses')->get()
                ->map(fn ($row) => ['device' => $row->device, 'uses' => (int) $row->uses]);

            return $this->ok([
                'unit' => $this->unit(),
                'totals' => $this->totals($span),
                'previous' => $this->totals($before),
                'series' => array_values($series),
                'tools' => $tools,
                'hours' => $hours,
                'devices' => $devices,
                'year' => $this->year(),
                'classroom' => $this->classroom(),
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AnalyticsClass->api_summary');
        }
    }

    // The last 53 weeks day by day, whatever range is asked, and the runs of days in a row.
    private function year(): array
    {
        $zone = ClientTime::zone();
        $today = now($zone)->startOfDay();
        $span = [$today->copy()->subDays(370)->utc(), now()];
        $local = $this->localDate($span);
        $days = $this->events('open', $span)->selectRaw("date($local) as day, count(*) as uses")
            ->groupByRaw("date($local)")->orderBy('day')->pluck('uses', 'day')->map(fn ($uses) => (int) $uses)->all();

        $longest = 0;
        $run = 0;
        $last = null;
        foreach (array_keys($days) as $day) {
            $run = $last && Carbon::parse($last)->addDay()->toDateString() === $day ? $run + 1 : 1;
            $longest = max($longest, $run);
            $last = $day;
        }
        // A run is still going if its last day is today or yesterday.
        $current = $last && $last >= $today->copy()->subDay()->toDateString() ? $run : 0;

        return ['today' => $today->toDateString(), 'days' => (object) $days, 'streak' => $current, 'longest' => $longest];
    }

    // What was recorded about the classes in the asked days. Only counts leave here, no
    // student names.
    private function classroom(): array
    {
        $zone = ClientTime::zone();
        [$from, $to] = $this->range();
        $days = [$from->copy()->setTimezone($zone)->toDateString(), $to->copy()->setTimezone($zone)->toDateString()];
        $id = $this->user()->id;
        $mine = fn (string $model) => $model::where('user_id', $id)->whereBetween('day', $days)->orderBy('day')->lazy(200);

        $marks = ['p' => 0, 'a' => 0, 'l' => 0];
        $classes = [];
        $taken = 0;
        foreach ($mine(AttendanceDays::class) as $row) {
            $taken++;
            $class = $classes[$row->class_uid] ?? ['name' => '', 'days' => 0, 'p' => 0, 'a' => 0, 'l' => 0];
            $class['name'] = $row->class_name;
            $class['days']++;
            foreach ($row->marks ?? [] as $entry) {
                if (isset($marks[$entry['mark'] ?? ''])) {
                    $marks[$entry['mark']]++;
                    $class[$entry['mark']]++;
                }
            }
            $classes[$row->class_uid] = $class;
        }

        $badges = [];
        foreach ($mine(BadgeDays::class) as $row) {
            foreach ($row->awards ?? [] as $award) {
                $badges[$award['badge']] = ($badges[$award['badge']] ?? 0) + (int) $award['count'];
            }
        }
        $food = 0;
        foreach ($mine(AquariumDays::class) as $row) {
            $food += array_sum(array_column($row->foods ?? [], 'food'));
        }
        $rooms = Classrooms::where('user_id', $id)->withCount('students')->get();

        return [
            'attendance' => ['taken' => $taken] + $marks,
            'classes' => array_values($classes),
            'badges' => array_sum($badges),
            'food' => $food,
            'plans' => LessonPlans::where('user_id', $id)->count(),
            'rooms' => $rooms->count(),
            'students' => (int) $rooms->sum('students_count'),
        ];
    }

    // {items: [{uid, tool, kind, name, link?, file?, at}]}: sending an entry again renames it.
    public function api_history_add(): ResultClass
    {
        try {
            $validator = Validator::make(request()->all(), [
                'items' => ['required', 'array', 'max:50'],
                'items.*.uid' => ['required', 'string', 'max:40'],
                'items.*.tool' => ['required', 'string', 'regex:' . Tools::CODE],
                'items.*.kind' => ['required', 'in:' . implode(',', self::KINDS)],
                'items.*.name' => ['required', 'string', 'max:200'],
                // Only web addresses: they are shown as links.
                'items.*.link' => ['nullable', 'string', 'max:2000', 'regex:#^https?://#i'],
                'items.*.file' => ['nullable', 'string', 'max:64', 'regex:/^[A-Za-z0-9._-]+$/'],
                'items.*.at' => ['required', 'date'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $id = $this->user()->id;
            foreach (request()->input('items') as $item) {
                $at = Carbon::parse($item['at'])->setTimezone(config('app.timezone'));
                if ($at->isFuture() || $at->lt(now()->subDays(60))) {
                    $at = now();
                }
                $link = $item['link'] ?? null;
                $row = ToolHistory::firstOrNew(['user_id' => $id, 'uid' => $item['uid']]);
                $row->fill([
                    'tool_code' => $item['tool'],
                    'kind' => $item['kind'],
                    'item' => hash_hmac('sha256', $item['kind'] . "\n" . ($link ?? $item['name']), (string) config('app.key')),
                    'name' => $item['name'],
                    'link' => $link,
                    'file_key' => $item['file'] ?? null,
                    'create_date' => $row->create_date ?? $at,
                ])->save();
            }
            $oldest = ToolHistory::where('user_id', $id)->orderByDesc('id')->skip(self::MOST_HISTORY)->value('id');
            if ($oldest) {
                ToolHistory::where('user_id', $id)->where('id', '<=', $oldest)->delete();
            }

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AnalyticsClass->api_history_add');
        }
    }

    // {from?, to?}: what was used in those days, each thing once with how many times.
    public function api_history(): ResultClass
    {
        try {
            if (!$this->filtersValid()) {
                return $this->fail('bad_request');
            }
            $items = [];
            $rows = ToolHistory::where('user_id', $this->user()->id)->whereBetween('create_date', $this->range())
                ->orderByDesc('create_date')->orderByDesc('id')->limit(self::MOST_HISTORY)->get();
            foreach ($rows as $row) {
                // Newest first: the first row met gives the name and the last time.
                if (isset($items[$row->item])) {
                    $items[$row->item]['times']++;
                    $items[$row->item]['file'] ??= $row->file_key;
                    continue;
                }
                $items[$row->item] = [
                    'item' => $row->item,
                    'tool' => $row->tool_code,
                    'kind' => $row->kind,
                    'name' => $row->name,
                    'link' => $row->link,
                    'file' => $row->file_key,
                    'times' => 1,
                    'last' => $row->create_date->toIso8601String(),
                ];
            }

            return $this->ok(['items' => array_values($items)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AnalyticsClass->api_history');
        }
    }

    // {item} forgets one thing (every time it was used); {all: true} forgets the whole history.
    public function api_history_delete(): ResultClass
    {
        try {
            $item = (string) Read::get('item', '');
            if ($item === '' && Read::get('all') !== true) {
                return $this->fail('bad_request');
            }
            ToolHistory::where('user_id', $this->user()->id)->when($item !== '', fn ($q) => $q->where('item', $item))->delete();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AnalyticsClass->api_history_delete');
        }
    }
}
