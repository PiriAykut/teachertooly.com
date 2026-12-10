<?php

namespace App\Code\Repositories;

use App\Code\Services\School;
use App\Code\Tools\ResultClass;
use App\Models\AquariumDays;
use App\Models\AttendanceDays;
use App\Models\auth\Users;
use App\Models\BadgeDays;
use App\Models\Classrooms;
use Closure;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

// The REST API of the school package (/api/v1, documented at /api-docs): the classes and
// students of the package's teachers (read and write), their attendance and analytics (read).
// A class id is unique only within its teacher, so a class is always teacher id + class id.
class SchoolApiClass extends Base
{
    // The same limits as the app's own saving (ClassesClass), so that what is written here
    // can be saved again from the teacher's device.
    private const MOST_CLASSES = 100;
    private const MOST_NAME_TEXT = 20000;

    private const MOST_RANGE_DAYS = 366;
    private const DEFAULT_RANGE_DAYS = 90;
    private const MARKS = ['p' => 'present', 'a' => 'absent', 'l' => 'late'];

    private ?Collection $teachers = null;

    public function __construct(private Users $owner)
    {
    }

    // GET /teachers
    public function teachers(): ResultClass
    {
        return $this->ok(['teachers' => $this->all()->map(fn (Users $teacher) => [
            'id' => $teacher->id,
            'email' => $teacher->email,
            'name' => $teacher->name,
        ])->values()]);
    }

    // GET /classes ?teacher_id
    public function classes(): ResultClass
    {
        $teachers = $this->chosen();
        if ($teachers === null) {
            return $this->fail('not_found');
        }
        $classrooms = Classrooms::whereIn('user_id', $teachers->keys())->withCount('students')
            ->orderBy('user_id')->orderBy('position')->get();

        return $this->ok(['classes' => $classrooms->map(fn (Classrooms $classroom) => [
            'teacher_id' => $classroom->user_id,
            'id' => $classroom->uid,
            'name' => $classroom->name,
            'student_count' => (int) $classroom->students_count,
        ])->values()]);
    }

    // GET /teachers/{teacher}/classes/{class}
    public function classShow(int $teacher, string $class): ResultClass
    {
        $classroom = $this->classroom($teacher, $class);

        return $classroom ? $this->ok(['class' => $this->shown($classroom)]) : $this->fail('not_found');
    }

    // GET /teachers/{teacher}/classes/{class}/students
    public function studentsShow(int $teacher, string $class): ResultClass
    {
        $classroom = $this->classroom($teacher, $class);

        return $classroom ? $this->ok(['students' => $this->students($classroom)]) : $this->fail('not_found');
    }

    // PUT /teachers/{teacher}/classes/{class} {name, students?}: changes the class, or makes
    // it when the teacher has none with that id. Without `students` its students stay.
    public function classSave(int $teacher, string $class): ResultClass
    {
        return $this->write($teacher, $class, ['name' => ['present', 'nullable', 'string', 'max:60'], 'students' => ['sometimes', 'array', 'max:500']], true);
    }

    // PUT /teachers/{teacher}/classes/{class}/students {students: []}: the whole list.
    public function studentsSave(int $teacher, string $class): ResultClass
    {
        return $this->write($teacher, $class, ['students' => ['present', 'array', 'max:500']], false);
    }

    // GET /attendance ?teacher_id&class_id&from&to&page&per_page, newest day first.
    public function attendance(): ResultClass
    {
        $teachers = $this->chosen();
        if ($teachers === null) {
            return $this->fail('not_found');
        }
        $range = $this->range();
        $paging = Validator::make(request()->query(), [
            'page' => ['sometimes', 'integer', 'min:1', 'max:100000'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:500'],
        ]);
        if ($range === null || $paging->fails() || !$this->classFilterOk()) {
            return $this->fail('bad_request');
        }
        $page = (int) request()->query('page', 1);
        $per = (int) request()->query('per_page', 100);
        $query = $this->days(AttendanceDays::class, $teachers, $range);
        $total = (clone $query)->count();
        $rows = $query->orderByDesc('day')->orderBy('id')->forPage($page, $per)->get();

        return $this->ok([
            'from' => $range[0],
            'to' => $range[1],
            'page' => $page,
            'pages' => (int) ceil($total / $per),
            'total' => $total,
            'attendance' => $rows->map(fn (AttendanceDays $row) => [
                'teacher_id' => (int) $row->user_id,
                'class_id' => $row->class_uid,
                'class_name' => $row->class_name,
                'date' => substr((string) $row->day, 0, 10),
                'records' => array_map(fn (array $mark) => $this->student($mark['name']) + ['status' => self::MARKS[$mark['mark']]], $row->marks),
            ])->values(),
        ]);
    }

    // GET /analytics ?teacher_id&class_id&from&to: attendance, badges and aquarium food added
    // up; per student as well when one class is asked for.
    public function analytics(): ResultClass
    {
        $teachers = $this->chosen();
        if ($teachers === null) {
            return $this->fail('not_found');
        }
        $range = $this->range();
        if ($range === null || !$this->classFilterOk()) {
            return $this->fail('bad_request');
        }
        $only = request()->query('class_id');
        $classrooms = Classrooms::whereIn('user_id', $teachers->keys())->when($only !== null, fn ($q) => $q->where('uid', $only))
            ->withCount('students')->orderBy('user_id')->orderBy('position')->get();
        $current = $classrooms->keyBy(fn (Classrooms $c) => "{$c->user_id}|{$c->uid}");

        $none = ['days' => 0, 'present' => 0, 'absent' => 0, 'late' => 0, 'badges' => 0, 'food' => 0];
        $total = $none;
        $daily = [];
        $students = [];
        // The current classes are listed even when nothing was recorded for them.
        $classes = $current->map(fn () => $none)->all();
        $names = $current->map(fn (Classrooms $c) => $c->name)->all();

        $add = function (string $key, string $field, int $count, ?string $student = null) use (&$classes, &$total, &$students, $none, $only) {
            $classes[$key] ??= $none;
            $classes[$key][$field] += $count;
            $total[$field] += $count;
            if ($only !== null && $student !== null) {
                $students[$student] ??= $none;
                $students[$student][$field] += $count;
            }
        };
        // Every day of one kind of record, a few hundred at a time.
        $each = function (string $model, Closure $take) use ($teachers, $range, &$names) {
            foreach ($this->days($model, $teachers, $range)->lazyById(200) as $row) {
                $key = "{$row->user_id}|{$row->class_uid}";
                $names[$key] ??= $row->class_name;
                $take($key, $row);
            }
        };

        $each(AttendanceDays::class, function (string $key, $row) use ($add, &$daily) {
            $date = substr((string) $row->day, 0, 10);
            $daily[$date] ??= ['present' => 0, 'absent' => 0, 'late' => 0];
            $add($key, 'days', 1);
            foreach ($row->marks as $mark) {
                $status = self::MARKS[$mark['mark']];
                $add($key, $status, 1, $mark['name']);
                $daily[$date][$status]++;
            }
        });
        $each(BadgeDays::class, function (string $key, $row) use ($add) {
            foreach ($row->awards as $award) {
                $add($key, 'badges', $award['count'], $award['name']);
            }
        });
        $each(AquariumDays::class, function (string $key, $row) use ($add) {
            foreach ($row->foods as $food) {
                $add($key, 'food', $food['food'], $food['name']);
            }
        });

        ksort($daily);
        $data = [
            'from' => $range[0],
            'to' => $range[1],
            'totals' => ['teachers' => $teachers->count(), 'classes' => $classrooms->count(), 'students' => (int) $classrooms->sum('students_count')],
            'attendance' => ['days' => $total['days']] + $this->rated($total),
            'badges' => $total['badges'],
            'food' => $total['food'],
            'daily' => collect($daily)->map(fn (array $day, string $date) => ['date' => $date] + $this->rated($day))->values(),
            'classes' => collect($classes)->map(function (array $sum, string $key) use ($names, $current) {
                [$teacher, $uid] = explode('|', $key, 2);

                return [
                    'teacher_id' => (int) $teacher,
                    'class_id' => $uid,
                    'name' => $names[$key] ?? '',
                    // null: the class has records but was deleted since.
                    'student_count' => $current->has($key) ? (int) $current[$key]->students_count : null,
                    'attendance' => ['days' => $sum['days']] + $this->rated($sum),
                    'badges' => $sum['badges'],
                    'food' => $sum['food'],
                ];
            })->values(),
        ];
        if ($only !== null) {
            $data['students'] = collect($students)->map(fn (array $sum, $line) => $this->student((string) $line)
                + $this->rated($sum) + ['badges' => $sum['badges'], 'food' => $sum['food']])->values();
        }

        return $this->ok($data);
    }

    private function write(int $teacher, string $class, array $rules, bool $mayCreate): ResultClass
    {
        if (!$this->all()->has($teacher)) {
            return $this->fail('not_found');
        }
        if (!preg_match('/^[A-Za-z0-9_-]{1,32}$/', $class)) {
            return $this->fail('bad_request');
        }
        // Only the body counts, never the address.
        $body = request()->json()->all();
        if (Validator::make($body, $rules)->fails()) {
            return $this->fail('bad_request');
        }
        $lines = null;
        if (array_key_exists('students', $body)) {
            $lines = $this->lines($body['students']);
            if ($lines === null) {
                return $this->fail('bad_request');
            }
            if (mb_strlen(implode("\n", $lines)) > self::MOST_NAME_TEXT) {
                return $this->fail('too_large');
            }
        }

        return DB::transaction(function () use ($teacher, $class, $body, $lines, $mayCreate) {
            // One writer at a time per teacher, so a class is never made twice.
            $user = Users::lockForUpdate()->find($teacher);
            $classroom = $user->classrooms()->where('uid', $class)->first();
            $created = false;
            if (!$classroom) {
                if (!$mayCreate) {
                    return $this->fail('not_found');
                }
                $count = $user->classrooms()->count();
                if ($count >= self::MOST_CLASSES) {
                    return $this->fail('too_many');
                }
                $classroom = $user->classrooms()->create([
                    'uid' => $class,
                    'name' => '',
                    'position' => $count ? (int) $user->classrooms()->max('position') + 1 : 0,
                    'is_active' => $count === 0,
                    'create_date' => now(),
                ]);
                $created = true;
            }
            if (array_key_exists('name', $body)) {
                $classroom->update(['name' => trim((string) $body['name'])]);
            }
            if ($lines !== null) {
                $classroom->students()->delete();
                foreach ($lines as $position => $line) {
                    $classroom->students()->create(['name' => $line, 'position' => $position, 'create_date' => now()]);
                }
            }
            // The teacher's devices take the account's classes when this number moves.
            $user->increment('classes_version');

            return $this->ok(['created' => $created, 'class' => $this->shown($classroom)]);
        });
    }

    // Students as the app keeps them: one line each, "number name" or just the name.
    // null when one of them is not acceptable.
    private function lines(array $students): ?array
    {
        $lines = [];
        foreach ($students as $student) {
            $name = is_array($student) ? ($student['name'] ?? null) : $student;
            $number = is_array($student) ? ($student['number'] ?? null) : null;
            if (!is_string($name) || ($number !== null && !is_string($number) && !is_int($number))) {
                return null;
            }
            $name = trim(preg_replace('/\s+/u', ' ', $name) ?? '');
            $number = trim((string) $number);
            if ($name === '' || ($number !== '' && !preg_match('/^\d{1,20}$/', $number))) {
                return null;
            }
            $line = $number === '' ? $name : "$number $name";
            if (mb_strlen($line) > 120) {
                return null;
            }
            $lines[] = $line;
        }

        return $lines;
    }

    private function student(string $line): array
    {
        return preg_match('/^(\d+)\s+(.+)$/su', trim($line), $found)
            ? ['number' => $found[1], 'name' => trim($found[2])]
            : ['number' => null, 'name' => trim($line)];
    }

    private function students(Classrooms $classroom): array
    {
        return $classroom->students()->get()->map(fn ($student) => $this->student($student->name))->all();
    }

    private function shown(Classrooms $classroom): array
    {
        $students = $this->students($classroom);

        return [
            'teacher_id' => (int) $classroom->user_id,
            'id' => $classroom->uid,
            'name' => $classroom->name,
            'student_count' => count($students),
            'students' => $students,
        ];
    }

    // Late counts as having come, as on the app's own attendance report.
    private function rated(array $sum): array
    {
        $all = $sum['present'] + $sum['absent'] + $sum['late'];

        return [
            'present' => $sum['present'],
            'absent' => $sum['absent'],
            'late' => $sum['late'],
            'rate' => $all ? round(($sum['present'] + $sum['late']) / $all, 4) : null,
        ];
    }

    // The package's teachers, by id.
    private function all(): Collection
    {
        return $this->teachers ??= School::teachers($this->owner)->keyBy('id');
    }

    // All of them, or the one asked for with ?teacher_id; null when that one is not in the package.
    private function chosen(): ?Collection
    {
        $id = request()->query('teacher_id');
        if ($id === null) {
            return $this->all();
        }
        $teacher = is_string($id) && ctype_digit($id) ? $this->all()->get((int) $id) : null;

        return $teacher ? collect([$teacher->id => $teacher]) : null;
    }

    private function classroom(int $teacher, string $class): ?Classrooms
    {
        return $this->all()->has($teacher) ? Classrooms::where('user_id', $teacher)->where('uid', $class)->first() : null;
    }

    // class_id means something only together with teacher_id.
    private function classFilterOk(): bool
    {
        $class = request()->query('class_id');

        return $class === null || (is_string($class) && strlen($class) <= 32 && request()->query('teacher_id') !== null);
    }

    // [from, to], the last 90 days unless asked otherwise; null when it makes no sense.
    private function range(): ?array
    {
        $rule = ['sometimes', 'date_format:Y-m-d', 'after:2000-01-01', 'before:2100-01-01'];
        if (Validator::make(request()->query(), ['from' => $rule, 'to' => $rule])->fails()) {
            return null;
        }
        $to = Carbon::parse(request()->query('to') ?? now()->toDateString());
        $from = request()->query('from') !== null ? Carbon::parse(request()->query('from')) : $to->copy()->subDays(self::DEFAULT_RANGE_DAYS - 1);

        return $from->gt($to) || $from->diffInDays($to) >= self::MOST_RANGE_DAYS ? null : [$from->toDateString(), $to->toDateString()];
    }

    private function days(string $model, Collection $teachers, array $range)
    {
        $class = request()->query('class_id');

        return $model::whereIn('user_id', $teachers->keys())->whereBetween('day', $range)
            ->when($class !== null, fn ($q) => $q->where('class_uid', $class));
    }
}
