<?php

namespace App\Code\Repositories;

use App\Code\Services\Visibility;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\auth\Users;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

// The material library. Keeping and sharing need an account; looking and taking a copy do not.
// What is saved is private until its owner says otherwise, and something made public is listed
// only after an admin has looked at it. Changing it sends it back for another look.
class LibraryClass extends Base
{
    private const MAX_EACH = 300000;
    private const MAX_OWN = 200;

    private function run(\Closure $work, string $where, bool $account = true): ResultClass
    {
        try {
            if (!Visibility::tool('library')) {
                return $this->fail('tool_off');
            }
            $user = Auth::guard('sanctum')->user();
            $user = $user && (int) $user->status === Users::STATUS_ACTIVE ? $user : null;
            if ($account && !$user) {
                return $this->fail('login_required');
            }

            return $work($user);
        } catch (\Throwable $th) {
            return $this->error($th, $where);
        }
    }

    private function row(object $row, bool $mine = false, bool $full = false): array
    {
        return [
            'uid' => $row->uid, 'tool' => $row->tool, 'title' => $row->title, 'description' => $row->description, 'level' => $row->level, 'subject' => $row->subject,
            'language' => $row->language, 'author' => $row->author, 'copies' => (int) $row->copies, 'date' => Carbon::parse($row->update_date)->toIso8601String(),
        ] + ($mine ? ['visibility' => $row->visibility, 'review' => $row->review, 'note' => $row->review_note] : []) + ($full ? ['data' => json_decode($row->data, true)] : []);
    }

    private function listed()
    {
        // A tool that is switched off takes its materials with it.
        $off = array_filter(array_keys(Visibility::registry()['tools']), fn (string $id) => !Visibility::tool($id));

        return DB::table('materials')->where('visibility', 'public')->where('review', 'approved')->whereNotIn('tool', $off);
    }

    // {query?, tool?, level?, subject?, language?, page?}
    public function api_list(): ResultClass
    {
        return $this->run(function () {
            $query = $this->listed();
            foreach (['tool', 'level', 'subject', 'language'] as $name) {
                if (is_string($value = Read::get($name))) {
                    $query->where($name, $value);
                }
            }
            if (is_string($words = Read::get('query'))) {
                foreach (array_slice(preg_split('/\s+/u', mb_substr($words, 0, 80)), 0, 6) as $word) {
                    $like = '%' . addcslashes($word, '%_\\') . '%';
                    $query->where(fn ($q) => $q->where('title', 'like', $like)->orWhere('description', 'like', $like));
                }
            }
            $page = max(1, min(500, (int) Read::get('page', 1)));
            $rows = $query->orderByDesc('update_date')->orderByDesc('id')->offset(($page - 1) * 24)->limit(25)
                ->get(['uid', 'tool', 'title', 'description', 'level', 'subject', 'language', 'author', 'copies', 'update_date']);

            return $this->ok(['items' => $rows->take(24)->map(fn (object $row) => $this->row($row)), 'more' => $rows->count() > 24]);
        }, 'LibraryClass->api_list', false);
    }

    public function api_mine(): ResultClass
    {
        return $this->run(fn (Users $user) => $this->ok(['items' => DB::table('materials')->where('user_id', $user->id)->orderByDesc('update_date')->orderByDesc('id')->get()
            ->map(fn (object $row) => $this->row($row, true))]), 'LibraryClass->api_mine');
    }

    // {uid}: one's own, one shared by address, or one listed.
    public function api_get(): ResultClass
    {
        return $this->run(function (?Users $user) {
            $row = DB::table('materials')->where('uid', (string) Read::get('uid', ''))->first();
            $mine = $row && $user && (int) $row->user_id === $user->id;
            if (!$row || !($mine || $row->visibility === 'link' || ($row->visibility === 'public' && $row->review === 'approved')) || !Visibility::tool($row->tool)) {
                return $this->fail('not_found');
            }
            if (!$mine && Read::get('copy')) {
                DB::table('materials')->where('id', $row->id)->increment('copies');
            }

            return $this->ok($this->row($row, $mine, true));
        }, 'LibraryClass->api_get', false);
    }

    // {uid?, tool, title, description?, level?, subject?, language?, author?, data, visibility, rights?}
    public function api_save(): ResultClass
    {
        return $this->run(function (Users $user) {
            $validator = Validator::make(request()->all(), [
                'tool' => ['required', 'string', fn (string $name, mixed $value, \Closure $fail) => isset(Visibility::registry()['tools'][$value]) ?: $fail('unknown')],
                'title' => ['required', 'string', 'max:120'],
                'description' => ['nullable', 'string', 'max:500'],
                'level' => ['nullable', 'string', 'max:20'],
                'subject' => ['nullable', 'string', 'max:40'],
                'language' => ['nullable', 'string', 'max:8'],
                'author' => ['nullable', 'string', 'max:80'],
                'data' => ['required', 'array'],
                'visibility' => ['required', 'in:private,link,public'],
                // Whoever shares says that it is theirs to share and names no pupil.
                'rights' => ['exclude_if:visibility,private', 'required', 'accepted'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $data = json_encode(request()->input('data'), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
            if (strlen($data) > self::MAX_EACH) {
                return $this->fail('too_large');
            }
            $uid = (string) Read::get('uid', '');
            $row = $uid === '' ? null : DB::table('materials')->where('uid', $uid)->where('user_id', $user->id)->first();
            if ($uid !== '' && !$row) {
                return $this->fail('not_found');
            }
            if (!$row && DB::table('materials')->where('user_id', $user->id)->count() >= self::MAX_OWN) {
                return $this->fail('too_many');
            }
            $values = collect($validator->validated())->except(['rights', 'data'])->all() + ['data' => $data, 'update_date' => now()];
            $values['review'] = $values['visibility'] === 'public' ? 'waiting' : 'none';
            $values['review_note'] = null;
            if ($row) {
                DB::table('materials')->where('id', $row->id)->update($values);
            } else {
                DB::table('materials')->insert($values + ['uid' => $uid = Str::random(24), 'user_id' => $user->id, 'create_date' => now()]);
            }

            return $this->ok($this->row(DB::table('materials')->where('uid', $uid)->first(), true));
        }, 'LibraryClass->api_save');
    }

    public function api_delete(): ResultClass
    {
        return $this->run(function (Users $user) {
            DB::table('materials')->where('uid', (string) Read::get('uid', ''))->where('user_id', $user->id)->delete();

            return $this->ok();
        }, 'LibraryClass->api_delete');
    }

    // {uid, reason}
    public function api_report(): ResultClass
    {
        return $this->run(function (?Users $user) {
            $row = DB::table('materials')->where('uid', (string) Read::get('uid', ''))->where('visibility', '!=', 'private')->first();
            $reason = mb_substr((string) Read::get('reason', ''), 0, 300);
            if (!$row || $reason === '') {
                return $this->fail('bad_request');
            }
            $reporter = hash_hmac('sha256', $user ? "user:{$user->id}" : 'ip:' . request()->ip(), (string) config('app.key'));
            DB::table('material_reports')->insertOrIgnore(['material_id' => $row->id, 'reporter' => $reporter, 'reason' => $reason, 'create_date' => now()]);

            return $this->ok();
        }, 'LibraryClass->api_report', false);
    }
}
