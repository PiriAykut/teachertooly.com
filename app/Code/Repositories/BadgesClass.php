<?php

namespace App\Code\Repositories;

use App\Code\Services\Plan;
use App\Code\Tools\ResultClass;
use App\Models\BadgeDays;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Validator;

// The badges of each of a teacher's classes, one row per day: of the signed-in one, or
// (through a paired board, PairClass->api_badges) of the account given here. A badge is the
// site's id of it ("help", or "c-…" for one the teacher made); its name and picture stay in
// the teacher's synced settings.
class BadgesClass extends Base
{
    private const MOST_DAYS = 3000;

    public function __construct(private ?Users $for = null)
    {
    }

    private function owner(): Users
    {
        return $this->for ?? $this->user();
    }

    private function mine()
    {
        return BadgeDays::where('user_id', $this->owner()->id);
    }

    private function shown(BadgeDays $row): array
    {
        return [
            'class_id' => $row->class_uid,
            'class_name' => $row->class_name,
            'date' => substr((string) $row->day, 0, 10),
            'awards' => $row->awards,
        ];
    }

    // All the days, or one class's.
    public function days(?string $class = null)
    {
        return $this->mine()->when($class !== null, fn ($q) => $q->where('class_uid', $class))
            ->orderBy('day')->get()->map(fn ($row) => $this->shown($row))->values();
    }

    public function api_list(): ResultClass
    {
        try {
            return $this->ok(['days' => $this->days()]);
        } catch (\Throwable $th) {
            return $this->error($th, 'BadgesClass->api_list');
        }
    }

    // {class_id, class_name, date, awards: [{name, badge, count}]}: saving a day again
    // replaces it; a day without badges is removed.
    public function api_save(): ResultClass
    {
        try {
            if (!Plan::full($this->owner())) {
                return $this->fail('pro_required');
            }
            $validator = Validator::make(request()->all(), [
                'class_id' => ['required', 'string', 'max:32'],
                'class_name' => ['nullable', 'string', 'max:60'],
                'date' => ['required', 'date_format:Y-m-d', 'after:2000-01-01', 'before:2100-01-01'],
                'awards' => ['present', 'array', 'max:2000'],
                'awards.*.name' => ['required', 'string', 'max:120'],
                'awards.*.badge' => ['required', 'string', 'max:40', 'regex:/^[a-z0-9-]+$/'],
                'awards.*.count' => ['required', 'integer', 'min:1', 'max:999'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $key = ['class_uid' => request()->input('class_id'), 'day' => request()->input('date')];
            $awards = array_values(request()->input('awards', []));
            if (!$awards) {
                $this->mine()->where($key)->delete();

                return $this->ok();
            }
            if (!$this->mine()->where($key)->exists() && $this->mine()->count() >= self::MOST_DAYS) {
                return $this->fail('full');
            }
            $row = BadgeDays::updateOrCreate(['user_id' => $this->owner()->id] + $key, [
                'class_name' => trim((string) request()->input('class_name', '')),
                'awards' => array_map(fn ($item) => [
                    'name' => $item['name'], 'badge' => $item['badge'], 'count' => (int) $item['count'],
                ], $awards),
                'saved_date' => now(),
            ]);

            return $this->ok(['day' => $this->shown($row)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'BadgesClass->api_save');
        }
    }

    // {class_id, date?}: one day, or without a date every badge of the class.
    public function api_delete(): ResultClass
    {
        try {
            $validator = Validator::make(request()->all(), [
                'class_id' => ['required', 'string', 'max:32'],
                'date' => ['nullable', 'date_format:Y-m-d'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $date = request()->input('date');
            $this->mine()->where('class_uid', request()->input('class_id'))
                ->when($date, fn ($q) => $q->where('day', $date))->delete();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'BadgesClass->api_delete');
        }
    }
}
