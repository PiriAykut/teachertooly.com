<?php

namespace App\Code\Repositories;

use App\Code\Services\Plan;
use App\Code\Tools\ResultClass;
use App\Models\AquariumDays;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Validator;

// The aquarium of each of a teacher's classes, one row per day: of the signed-in one, or
// (through a paired board, PairClass->api_aquarium) of the account given here.
class AquariumClass extends Base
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
        return AquariumDays::where('user_id', $this->owner()->id);
    }

    private function shown(AquariumDays $row): array
    {
        return [
            'class_id' => $row->class_uid,
            'class_name' => $row->class_name,
            'date' => substr((string) $row->day, 0, 10),
            'foods' => $row->foods,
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
            return $this->error($th, 'AquariumClass->api_list');
        }
    }

    // {class_id, class_name, date, foods: [{name, food}]}: saving a day again replaces it;
    // a day without food is removed.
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
                'foods' => ['present', 'array', 'max:500'],
                'foods.*.name' => ['required', 'string', 'max:120'],
                'foods.*.food' => ['required', 'integer', 'min:1', 'max:9999'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $key = ['class_uid' => request()->input('class_id'), 'day' => request()->input('date')];
            $foods = array_values(request()->input('foods', []));
            if (!$foods) {
                $this->mine()->where($key)->delete();

                return $this->ok();
            }
            if (!$this->mine()->where($key)->exists() && $this->mine()->count() >= self::MOST_DAYS) {
                return $this->fail('full');
            }
            $row = AquariumDays::updateOrCreate(['user_id' => $this->owner()->id] + $key, [
                'class_name' => trim((string) request()->input('class_name', '')),
                'foods' => array_map(fn ($item) => ['name' => $item['name'], 'food' => (int) $item['food']], $foods),
                'saved_date' => now(),
            ]);

            return $this->ok(['day' => $this->shown($row)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AquariumClass->api_save');
        }
    }

    // {class_id, date?}: one day, or without a date the class's whole aquarium (emptying it).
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
            return $this->error($th, 'AquariumClass->api_delete');
        }
    }
}
