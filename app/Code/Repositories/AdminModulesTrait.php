<?php

namespace App\Code\Repositories;

use App\Code\Services\Visibility;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

// The admin's switches for modules and tools, the library's materials waiting for a look.
trait AdminModulesTrait
{
    public function api_modules(): ResultClass
    {
        try {
            return $this->modules();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_modules');
        }
    }

    private function modules(): ResultClass
    {
        $seen = DB::table('tool_visibility')->pluck('update_date', 'target');

        return $this->ok(Visibility::shown() + [
            'changed' => $seen->map(fn (string $date) => Carbon::parse($date)->toIso8601String()),
            'log' => DB::table('tool_visibility_log')->orderByDesc('id')->limit(100)->get()->map(fn (object $row) => [
                'id' => $row->id, 'email' => $row->email, 'target' => $row->target,
                'old' => (bool) $row->old_value, 'new' => (bool) $row->new_value, 'date' => Carbon::parse($row->create_date)->toIso8601String(),
            ]),
        ]);
    }

    // {targets: ["module:lab", "tool:quiz"], enabled}
    public function api_modules_switch(): ResultClass
    {
        try {
            $validator = Validator::make(request()->all(), [
                'targets' => ['required', 'array', 'min:1', 'max:300'],
                'targets.*' => ['required', 'string', 'max:80', fn (string $name, mixed $value, \Closure $fail) => is_string($value) && Visibility::known($value) ?: $fail('unknown')],
                'enabled' => ['required', 'boolean'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            Visibility::switch(request()->input('targets'), request()->boolean('enabled'), $this->user());

            return $this->modules();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_modules_switch');
        }
    }

    // {state: waiting|reported|approved|rejected}
    public function api_materials(): ResultClass
    {
        try {
            return $this->materials();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_materials');
        }
    }

    private function materials(): ResultClass
    {
        $state = (string) Read::get('state', 'waiting');
        $open = DB::table('material_reports')->where('done', false);
        $rows = DB::table('materials')->join('users', 'users.id', '=', 'materials.user_id')->where('materials.visibility', 'public')
            ->when($state === 'reported', fn ($query) => $query->whereIn('materials.id', (clone $open)->select('material_id')), fn ($query) => $query->where('materials.review', $state))
            ->orderBy('materials.update_date')->limit(100)->get(['materials.*', 'users.email']);
        $reasons = (clone $open)->whereIn('material_id', $rows->pluck('id'))->get()->groupBy('material_id');

        return $this->ok([
            'waiting' => DB::table('materials')->where('visibility', 'public')->where('review', 'waiting')->count(),
            'reported' => (clone $open)->distinct()->count('material_id'),
            'items' => $rows->map(fn (object $row) => [
                'uid' => $row->uid, 'tool' => $row->tool, 'title' => $row->title, 'description' => $row->description, 'email' => $row->email, 'author' => $row->author,
                'level' => $row->level, 'subject' => $row->subject, 'language' => $row->language, 'review' => $row->review, 'note' => $row->review_note, 'copies' => $row->copies,
                'date' => Carbon::parse($row->update_date)->toIso8601String(), 'data' => json_decode($row->data, true),
                'reports' => ($reasons[$row->id] ?? collect())->pluck('reason')->all(),
            ]),
        ]);
    }

    // {uid, review: approved|rejected, note?}: shown in the library or not. Also settles its reports.
    public function api_material_review(): ResultClass
    {
        try {
            $review = Read::get('review');
            $material = DB::table('materials')->where('uid', (string) Read::get('uid', ''))->where('visibility', 'public')->first();
            if (!$material || !in_array($review, ['approved', 'rejected'], true)) {
                return $this->fail('bad_request');
            }
            DB::transaction(function () use ($material, $review) {
                DB::table('materials')->where('id', $material->id)->update(['review' => $review, 'review_note' => mb_substr((string) Read::get('note', ''), 0, 300) ?: null]);
                DB::table('material_reports')->where('material_id', $material->id)->update(['done' => true]);
            });

            return $this->materials();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_material_review');
        }
    }
}
