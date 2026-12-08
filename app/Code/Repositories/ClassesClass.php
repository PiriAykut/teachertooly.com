<?php

namespace App\Code\Repositories;

use App\Code\Services\Plan;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\Classrooms;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

// A teacher's classes and their students. The site sends and receives the whole set at
// once: each class as {id, name, names} with one student per line in `names`.
class ClassesClass extends Base
{
    private function answer(): ResultClass
    {
        $user = $this->user()->fresh();
        $classrooms = $user->classrooms()->with('students')->get();

        return $this->ok([
            'classes' => $classrooms->map(fn (Classrooms $classroom) => [
                'id' => $classroom->uid,
                'name' => $classroom->name,
                'names' => $classroom->students->pluck('name')->implode("\n"),
            ])->values(),
            'active' => $classrooms->firstWhere('is_active', true)?->uid,
            'version' => (int) $user->classes_version,
        ]);
    }

    public function api_list(): ResultClass
    {
        try {
            return $this->answer();
        } catch (\Throwable $th) {
            return $this->error($th, 'ClassesClass->api_list');
        }
    }

    // {classes: [{id, name, names}], active}
    public function api_save(): ResultClass
    {
        try {
            if (!Plan::full($this->user())) {
                return $this->fail('pro_required');
            }
            $validator = Validator::make(request()->all(), [
                'classes' => ['present', 'array', 'max:100'],
                'classes.*.id' => ['required', 'string', 'max:32', 'distinct'],
                'classes.*.name' => ['nullable', 'string', 'max:60'],
                'classes.*.names' => ['nullable', 'string', 'max:20000'],
                'active' => ['nullable', 'string', 'max:32'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $classes = array_values(request()->input('classes', []));
            $active = Read::get('active');
            $user = $this->user();
            $limit = $user->planRules()['limits']['class_lists'];
            if ($limit !== null && count($classes) > $limit) {
                return $this->fail('pro_required', ['max_classes' => $limit]);
            }

            // The whole set replaces what was there: simplest, and a class list is small.
            DB::transaction(function () use ($user, $classes, $active) {
                $user->classrooms()->delete(); // students go with them (cascade)
                foreach ($classes as $position => $item) {
                    $classroom = $user->classrooms()->create([
                        'uid' => $item['id'],
                        'name' => trim((string) ($item['name'] ?? '')),
                        'position' => $position,
                        'is_active' => $item['id'] === $active,
                        'create_date' => now(),
                    ]);
                    $names = array_values(array_filter(array_map('trim', explode("\n", (string) ($item['names'] ?? ''))), 'strlen'));
                    foreach ($names as $index => $name) {
                        $classroom->students()->create(['name' => mb_substr($name, 0, 120), 'position' => $index, 'create_date' => now()]);
                    }
                }
                $user->increment('classes_version');
            });

            return $this->answer();
        } catch (\Throwable $th) {
            return $this->error($th, 'ClassesClass->api_save');
        }
    }
}
