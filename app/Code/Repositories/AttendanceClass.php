<?php

namespace App\Code\Repositories;

use App\Code\Services\Plan;
use App\Code\Tools\ResultClass;
use App\Models\AttendanceDays;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Validator;

// The finished attendances of a teacher, one per class and day: of the signed-in one, or
// (through a paired board, PairClass->api_attendance) of the account given here.
class AttendanceClass extends Base
{
    // About fifteen school years of one class; more than anyone needs, less than abuse.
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
        return AttendanceDays::where('user_id', $this->owner()->id);
    }

    private function shown(AttendanceDays $row): array
    {
        return [
            'class_id' => $row->class_uid,
            'class_name' => $row->class_name,
            'date' => substr((string) $row->day, 0, 10),
            'marks' => $row->marks,
        ];
    }

    private function key(array $more = []): ?array
    {
        $validator = Validator::make(request()->all(), $more + [
            'class_id' => ['required', 'string', 'max:32'],
            'date' => ['required', 'date_format:Y-m-d', 'after:2000-01-01', 'before:2100-01-01'],
        ]);

        return $validator->fails() ? null : ['class_uid' => request()->input('class_id'), 'day' => request()->input('date')];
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
            return $this->error($th, 'AttendanceClass->api_list');
        }
    }

    // {class_id, class_name, date, marks: [{name, mark}]}: saving a day again replaces it.
    public function api_save(): ResultClass
    {
        try {
            if (!Plan::full($this->owner())) {
                return $this->fail('pro_required');
            }
            $key = $this->key([
                'class_name' => ['nullable', 'string', 'max:60'],
                'marks' => ['required', 'array', 'max:500'],
                'marks.*.name' => ['required', 'string', 'max:120'],
                'marks.*.mark' => ['required', 'in:p,a,l'],
            ]);
            if ($key === null) {
                return $this->fail('bad_request');
            }
            if (!$this->mine()->where($key)->exists() && $this->mine()->count() >= self::MOST_DAYS) {
                return $this->fail('full');
            }
            $row = AttendanceDays::updateOrCreate(['user_id' => $this->owner()->id] + $key, [
                'class_name' => trim((string) request()->input('class_name', '')),
                'marks' => array_map(fn ($item) => ['name' => $item['name'], 'mark' => $item['mark']], array_values(request()->input('marks'))),
                'saved_date' => now(),
            ]);

            return $this->ok(['day' => $this->shown($row)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AttendanceClass->api_save');
        }
    }

    public function api_delete(): ResultClass
    {
        try {
            $key = $this->key();
            if ($key === null) {
                return $this->fail('bad_request');
            }
            $this->mine()->where($key)->delete();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AttendanceClass->api_delete');
        }
    }
}
