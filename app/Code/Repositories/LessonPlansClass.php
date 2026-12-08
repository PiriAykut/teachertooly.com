<?php

namespace App\Code\Repositories;

use App\Code\Services\Plan;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\LessonPlans;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Symfony\Component\HttpFoundation\StreamedResponse;

// A teacher's lesson plans: of the signed-in one, or (through a paired board,
// PairClass->api_lessonplans) of the account given here.
class LessonPlansClass extends Base
{
    private const MOST_PLANS = 100;
    private const MAX_DATA = 3000000;
    public const MAX_FILE_KB = 25 * 1024;
    private const MAX_BYTES = 300 * 1024 * 1024;

    public function __construct(private ?Users $for = null)
    {
    }

    private function owner(): Users
    {
        return $this->for ?? $this->user();
    }

    private function mine()
    {
        return LessonPlans::where('user_id', $this->owner()->id);
    }

    private function found(): ?LessonPlans
    {
        return $this->mine()->where('uid', (string) Read::get('id', ''))->first();
    }

    private function shown(LessonPlans $plan): array
    {
        return [
            'id' => $plan->uid,
            'name' => $plan->name,
            'class_id' => $plan->class_uid,
            'class_name' => $plan->class_name,
            'pages' => $plan->page_count,
            'updated' => $plan->update_date->toIso8601String(),
        ];
    }

    public function api_list(): ResultClass
    {
        try {
            return $this->ok(['plans' => $this->mine()->orderByDesc('update_date')->orderByDesc('id')->get()
                ->map(fn (LessonPlans $plan) => $this->shown($plan))->values()]);
        } catch (\Throwable $th) {
            return $this->error($th, 'LessonPlansClass->api_list');
        }
    }

    public function api_get(): ResultClass
    {
        try {
            return ($plan = $this->found())
                ? $this->ok(['plan' => $this->shown($plan), 'data' => $plan->data])
                : $this->fail('not_found');
        } catch (\Throwable $th) {
            return $this->error($th, 'LessonPlansClass->api_get');
        }
    }

    // {id, name, class_id?, class_name?, data?}: `data` is the pages as JSON text; without it
    // only the name and class of an existing plan change.
    public function api_save(): ResultClass
    {
        try {
            if (!Plan::full($this->owner())) {
                return $this->fail('pro_required');
            }
            $validator = Validator::make(request()->all(), [
                'id' => ['required', 'string', 'max:32', 'regex:/^[A-Za-z0-9-]+$/D'],
                'name' => ['required', 'string', 'max:80'],
                'class_id' => ['nullable', 'string', 'max:32'],
                'class_name' => ['nullable', 'string', 'max:60'],
                'data' => ['nullable', 'string', 'max:' . self::MAX_DATA],
            ]);
            if ($validator->fails()) {
                return $this->fail(isset($validator->failed()['data']) ? 'too_large' : 'bad_request');
            }
            $plan = $this->found();
            $data = request()->input('data');
            if (!$plan) {
                if ($data === null) {
                    return $this->fail('not_found');
                }
                if ($this->mine()->count() >= self::MOST_PLANS) {
                    return $this->fail('full');
                }
                $plan = new LessonPlans(['user_id' => $this->owner()->id, 'uid' => request()->input('id')]);
            }
            if ($data !== null) {
                $pages = json_decode($data, true)['pages'] ?? null;
                if (!is_array($pages) || !$pages || count($pages) > 50) {
                    return $this->fail('bad_request');
                }
                $plan->data = $data;
                $plan->page_count = count($pages);
            }
            $plan->fill([
                'name' => trim((string) request()->input('name')),
                'class_uid' => request()->input('class_id') ?: null,
                'class_name' => trim((string) request()->input('class_name', '')),
                'update_date' => now(),
            ])->save();
            if ($data !== null) {
                LessonPlans::prune($plan->user_id);
            }

            return $this->ok(['plan' => $this->shown($plan)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'LessonPlansClass->api_save');
        }
    }

    public function api_delete(): ResultClass
    {
        try {
            $this->found()?->delete();
            LessonPlans::prune($this->owner()->id);

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'LessonPlansClass->api_delete');
        }
    }

    // multipart {file}: a picture or file of a plan; answers with the name to keep in `data`.
    public function api_upload(): ResultClass
    {
        try {
            if (!Plan::full($this->owner())) {
                return $this->fail('pro_required');
            }
            $file = request()->file('file');
            // PHP drops a file larger than its own limit before it gets here.
            if (!$file || !$file->isValid() || $file->getSize() > self::MAX_FILE_KB * 1024) {
                return $this->fail('too_large');
            }
            $disk = Storage::disk('local');
            $folder = LessonPlans::folder($this->owner()->id);
            $name = hash_file('sha256', $file->getRealPath());
            if (!$disk->exists("$folder/$name")) {
                $used = array_sum(array_map(fn (string $path) => $disk->size($path), $disk->files($folder)));
                if ($used + $file->getSize() > self::MAX_BYTES) {
                    return $this->fail('full');
                }
                if (!$file->storeAs($folder, $name, 'local')) {
                    return $this->fail('failed');
                }
            }

            return $this->ok(['file' => $name]);
        } catch (\Throwable $th) {
            return $this->error($th, 'LessonPlansClass->api_upload');
        }
    }

    // {file}: its contents. Always sent as plain bytes; the plan knows what kind it is.
    public function api_file(): ResultClass|StreamedResponse
    {
        try {
            $name = (string) Read::get('file', '');
            $path = LessonPlans::folder($this->owner()->id) . "/$name";
            if (!preg_match('/^[a-f0-9]{64}$/D', $name) || !Storage::disk('local')->exists($path)) {
                return $this->fail('not_found');
            }

            return Storage::disk('local')->response($path, 'file', ['Content-Type' => 'application/octet-stream']);
        } catch (\Throwable $th) {
            return $this->error($th, 'LessonPlansClass->api_file');
        }
    }
}
