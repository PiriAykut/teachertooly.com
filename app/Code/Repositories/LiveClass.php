<?php

namespace App\Code\Repositories;

use App\Code\Services\Visibility;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

// Live participation: quiz, whiteboards, exit ticket, question box, quick feedback, word cloud.
// The teacher's device opens a session and says what the students' screens show; students join
// with the code and a nickname and send answers. The answer key never comes here: the teacher's
// device marks the answers and shows the result. No account on either side.
//
// The teacher's calls carry {device_id, secret} as in PairClass; the students' carry {code, token}.
class LiveClass extends Base
{
    // The tools that run a session.
    public const KINDS = ['livequiz', 'studentboard', 'exitticket', 'questionbox', 'quickfeedback', 'wordcloud'];
    private const MAX_PEOPLE = 200;
    private const MAX_ANSWERS = 5000;
    // A drawing is the largest answer.
    private const MAX_ANSWER = 40000;
    private const MAX_VIEW = 200000;
    private const HOURS = 12;

    private function run(\Closure $work, string $where): ResultClass
    {
        try {
            return $work();
        } catch (\Throwable $th) {
            return $this->error($th, $where);
        }
    }

    /* ---------- The teacher's device ---------- */

    private function host(\Closure $work, string $where): ResultClass
    {
        return $this->run(function () use ($work) {
            $key = (string) Read::get('device_id', '');
            $secret = Read::raw('secret');
            if (!preg_match('/^[A-Za-z0-9-]{16,40}$/D', $key) || strlen($secret) < 16 || strlen($secret) > 80) {
                return $this->fail('bad_request');
            }
            $hash = hash('sha256', $secret);
            $session = DB::table('live_sessions')->where('id', (int) Read::get('id', 0))->where('host_key', $key)->where('host_hash', $hash)->first();
            if (!$session && Read::get('id')) {
                return $this->fail('not_found');
            }
            if ($session && !Visibility::tool($session->kind)) {
                return $this->fail('tool_off');
            }

            return $work($session, $key, $hash);
        }, $where);
    }

    private function view(object $session): array
    {
        return [
            'id' => $session->id, 'code' => $session->code, 'kind' => $session->kind, 'settings' => json_decode($session->settings, true), 'locked' => (bool) $session->locked,
            'round' => $session->round, 'rev' => (int) $session->rev, 'ended' => $session->end_date !== null, 'now' => $this->now(),
        ];
    }

    private function now(): int
    {
        return (int) round(microtime(true) * 1000);
    }

    private function touch(object $session, array $values = []): object
    {
        DB::table('live_sessions')->where('id', $session->id)->update($values + ['update_date' => now()]);

        return DB::table('live_sessions')->where('id', $session->id)->first();
    }

    // {kind, settings?: {anonymous?, approve?, names?}}: a new session; the device's earlier one of that kind ends.
    public function api_open(): ResultClass
    {
        return $this->host(function (?object $session, string $key, string $hash) {
            $kind = Read::get('kind');
            if (!in_array($kind, self::KINDS, true)) {
                return $this->fail('bad_request');
            }
            if (!Visibility::tool($kind)) {
                return $this->fail('tool_off');
            }
            $settings = collect((array) request()->input('settings', []))->only(['anonymous', 'approve'])->map(fn (mixed $value) => $value === true)->all();
            $id = DB::transaction(function () use ($kind, $key, $hash, $settings) {
                DB::table('live_sessions')->where('host_key', $key)->where('host_hash', $hash)->where('kind', $kind)->whereNull('end_date')->update(['end_date' => now(), 'code' => null, 'round' => null]);
                do {
                    $code = (string) random_int(100000, 999999);
                } while (DB::table('live_sessions')->where('code', $code)->exists());

                return DB::table('live_sessions')->insertGetId([
                    'code' => $code, 'kind' => $kind, 'host_key' => $key, 'host_hash' => $hash, 'settings' => json_encode((object) $settings), 'create_date' => now(), 'update_date' => now(),
                ]);
            });

            return $this->ok($this->view(DB::table('live_sessions')->where('id', $id)->first()));
        }, 'LiveClass->api_open');
    }

    // {id, since}: who is here, and the answers after `since`.
    public function api_watch(): ResultClass
    {
        return $this->host(function (?object $session) {
            if (!$session) {
                return $this->fail('bad_request');
            }
            if (Carbon::parse($session->update_date)->lt(now()->subMinute())) {
                $session = $this->touch($session);
            }
            $anonymous = json_decode($session->settings, true)['anonymous'] ?? false;
            $answers = DB::table('live_answers')->where('session_id', $session->id)->where('id', '>', max(0, (int) Read::get('since', 0)))->orderBy('id')->limit(300)->get();

            return $this->ok($this->view($session) + [
                'people' => DB::table('live_people')->where('session_id', $session->id)->where('state', '!=', 'out')->orderBy('id')->get()->map(fn (object $person) => [
                    'id' => $person->id, 'name' => Crypt::decryptString($person->name), 'state' => $person->state, 'here' => Carbon::parse($person->last_seen_date)->gt(now()->subSeconds(20)),
                ]),
                'answers' => $answers->map(fn (object $answer) => [
                    'id' => $answer->id, 'person' => $anonymous ? null : $answer->person_id, 'round' => $answer->round, 'value' => json_decode(Crypt::decryptString($answer->value), true), 'took' => $answer->took,
                ]),
                'more' => $answers->count() === 300,
            ]);
        }, 'LiveClass->api_watch');
    }

    // {id, view, round?, max?, seconds?}: what the students see now and what they may answer.
    // `round` null closes answering; the same round again only changes the view.
    public function api_show(): ResultClass
    {
        return $this->host(function (?object $session) {
            $validator = Validator::make(request()->all(), [
                'view' => ['present', 'nullable', 'array'],
                'round' => ['nullable', 'string', 'max:40', 'regex:/^[A-Za-z0-9_-]+$/D'],
                'max' => ['nullable', 'integer', 'min:1', 'max:100'],
                'seconds' => ['nullable', 'integer', 'min:3', 'max:3600'],
            ]);
            if (!$session || $session->end_date || $validator->fails()) {
                return $this->fail('bad_request');
            }
            $view = json_encode(request()->input('view'), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
            if (strlen($view) > self::MAX_VIEW) {
                return $this->fail('too_large');
            }
            $round = Read::get('round');
            $values = ['view' => $view, 'rev' => DB::raw('rev + 1'), 'round' => $round];
            if ($round !== $session->round) {
                $seconds = Read::get('seconds');
                // Half a second more than the screens say, for the way here.
                $values += ['round_max' => (int) Read::get('max', 1), 'round_starts' => now()->format('Y-m-d H:i:s.v'), 'round_ends' => $round !== null && $seconds ? now()->addMilliseconds((int) $seconds * 1000 + 500)->format('Y-m-d H:i:s.v') : null];
            }

            return $this->ok($this->view($this->touch($session, $values)));
        }, 'LiveClass->api_show');
    }

    // {id, locked}: nobody else may join.
    public function api_lock(): ResultClass
    {
        return $this->host(fn (?object $session) => $session && !$session->end_date
            ? $this->ok($this->view($this->touch($session, ['locked' => request()->boolean('locked')])))
            : $this->fail('bad_request'), 'LiveClass->api_lock');
    }

    // {id, person, state: in|out}: lets a waiting student in, or takes one out.
    public function api_person(): ResultClass
    {
        return $this->host(function (?object $session) {
            $state = Read::get('state');
            if (!$session || !in_array($state, ['in', 'out'], true)) {
                return $this->fail('bad_request');
            }
            DB::table('live_people')->where('session_id', $session->id)->where('id', (int) Read::get('person', 0))->update(['state' => $state]);

            return $this->ok();
        }, 'LiveClass->api_person');
    }

    // {id, answer}: an unsuitable answer is deleted for good.
    public function api_drop(): ResultClass
    {
        return $this->host(function (?object $session) {
            if (!$session) {
                return $this->fail('bad_request');
            }
            DB::table('live_answers')->where('session_id', $session->id)->where('id', (int) Read::get('answer', 0))->delete();

            return $this->ok();
        }, 'LiveClass->api_drop');
    }

    // {id, erase?}: ends it; with `erase` its names and answers go at once instead of a day later.
    public function api_end(): ResultClass
    {
        return $this->host(function (?object $session) {
            if (!$session) {
                return $this->fail('bad_request');
            }
            if (request()->boolean('erase')) {
                DB::table('live_sessions')->where('id', $session->id)->delete();

                return $this->ok();
            }

            return $this->ok($this->view($this->touch($session, ['end_date' => $session->end_date ?? now(), 'code' => null, 'round' => null, 'rev' => DB::raw('rev + 1')])));
        }, 'LiveClass->api_end');
    }

    /* ---------- The students ---------- */

    private function session(): ?object
    {
        $code = preg_replace('/\D/', '', (string) Read::get('code', ''));
        $session = strlen($code) === 6 ? DB::table('live_sessions')->where('code', $code)->whereNull('end_date')->where('update_date', '>', now()->subHours(self::HOURS))->first() : null;

        return $session && Visibility::tool($session->kind) ? $session : null;
    }

    // {code}: what it is, before a name is asked for.
    public function api_find(): ResultClass
    {
        return $this->run(function () {
            $session = $this->session();
            if (!$session) {
                return $this->fail('bad_code');
            }

            return $this->ok(['kind' => $session->kind, 'locked' => (bool) $session->locked, 'anonymous' => json_decode($session->settings, true)['anonymous'] ?? false]);
        }, 'LiveClass->api_find');
    }

    // {code, name}: joins and gets the token that this browser goes on with.
    public function api_join(): ResultClass
    {
        return $this->run(function () {
            if (!$session = $this->session()) {
                return $this->fail('bad_code');
            }
            $name = trim(preg_replace('/[\p{C}\s]+/u', ' ', mb_substr((string) Read::get('name', ''), 0, 24)) ?? '');
            $settings = json_decode($session->settings, true);
            if ($name === '' && !($settings['anonymous'] ?? false)) {
                return $this->fail('bad_name');
            }
            if ($session->locked) {
                return $this->fail('locked');
            }
            $people = DB::table('live_people')->where('session_id', $session->id)->get(['name', 'state']);
            if ($people->count() >= self::MAX_PEOPLE) {
                return $this->fail('full');
            }
            // Two with the same nickname could not be told apart.
            $taken = $people->where('state', '!=', 'out')->map(fn (object $person) => mb_strtolower(Crypt::decryptString($person->name)))->all();
            for ($given = $name, $n = 2; $name !== '' && in_array(mb_strtolower($given), $taken, true); $n++) {
                $given = "$name $n";
            }
            $token = Str::random(40);
            $state = ($settings['approve'] ?? false) ? 'waiting' : 'in';
            $id = DB::table('live_people')->insertGetId([
                'session_id' => $session->id, 'token_hash' => hash('sha256', $token), 'name' => Crypt::encryptString($given), 'state' => $state, 'last_seen_date' => now(), 'create_date' => now(),
            ]);

            return $this->ok(['token' => $token, 'id' => $id, 'name' => $given]);
        }, 'LiveClass->api_join');
    }

    /** @return array{object, object}|null the session and the student */
    private function student(): ?array
    {
        $person = DB::table('live_people')->where('token_hash', hash('sha256', Read::raw('token')))->where('state', '!=', 'out')->first();
        $session = $person ? DB::table('live_sessions')->where('id', $person->session_id)->first() : null;
        if (!$session || !Visibility::tool($session->kind)) {
            return null;
        }
        if (Carbon::parse($person->last_seen_date)->lt(now()->subSeconds(8))) {
            DB::table('live_people')->where('id', $person->id)->update(['last_seen_date' => now()]);
        }

        return [$session, $person];
    }

    private function giver(object $person, string $round): string
    {
        return hash_hmac('sha256', "{$person->id}|$round", (string) config('app.key'));
    }

    // {token, rev}: the screen, when it has changed since `rev`.
    public function api_look(): ResultClass
    {
        return $this->run(function () {
            if (!$found = $this->student()) {
                return $this->fail('gone');
            }
            [$session, $person] = $found;
            $base = ['rev' => (int) $session->rev, 'kind' => $session->kind, 'state' => $person->state, 'ended' => $session->end_date !== null, 'now' => $this->now()];
            if ($person->state !== 'in' || ((int) Read::get('rev', 0) === (int) $session->rev && !Read::get('again'))) {
                return $this->ok($base);
            }

            return $this->ok($base + [
                'id' => $person->id, 'name' => Crypt::decryptString($person->name), 'view' => json_decode($session->view ?? 'null', true), 'round' => $session->round, 'max' => (int) $session->round_max,
                'ends' => $session->round_ends ? (int) round(Carbon::parse($session->round_ends)->getPreciseTimestamp(3)) - 500 : null,
                'sent' => $session->round === null ? 0 : DB::table('live_answers')->where('session_id', $session->id)->where('giver', $this->giver($person, $session->round))->count(),
            ]);
        }, 'LiveClass->api_look');
    }

    // {token, round, value}: one answer to what is open now.
    public function api_answer(): ResultClass
    {
        return $this->run(function () {
            if (!$found = $this->student()) {
                return $this->fail('gone');
            }
            [$session, $person] = $found;
            $value = json_encode(request()->input('value'), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
            if ($value === 'null' || strlen($value) > self::MAX_ANSWER) {
                return $this->fail('too_large');
            }
            if ($person->state !== 'in') {
                return $this->fail('waiting');
            }
            // The server's own clock decides, whatever the student's screen says.
            if ($session->end_date || $session->round === null || $session->round !== Read::get('round') || ($session->round_ends && Carbon::parse($session->round_ends)->isPast())) {
                return $this->fail('closed');
            }
            $giver = $this->giver($person, $session->round);

            return DB::transaction(function () use ($session, $person, $giver, $value) {
                // One answer of a student at a time, so two quick presses can't both count.
                DB::table('live_people')->where('id', $person->id)->lockForUpdate()->first();
                $given = DB::table('live_answers')->where('session_id', $session->id)->where('giver', $giver)->max('number') ?? 0;
                if ($given >= $session->round_max) {
                    return $this->fail('answered');
                }
                if (DB::table('live_answers')->where('session_id', $session->id)->count() >= self::MAX_ANSWERS) {
                    return $this->fail('full');
                }
                $settings = json_decode($session->settings, true);
                DB::table('live_answers')->insert([
                    'session_id' => $session->id, 'person_id' => ($settings['anonymous'] ?? false) ? null : $person->id, 'giver' => $giver, 'round' => $session->round, 'number' => $given + 1,
                    'value' => Crypt::encryptString($value), 'took' => $session->round_starts ? max(0, (int) Carbon::parse($session->round_starts)->diffInMilliseconds(now())) : null, 'create_date' => now()->format('Y-m-d H:i:s.v'),
                ]);

                return $this->ok(['sent' => $given + 1]);
            });
        }, 'LiveClass->api_answer');
    }

    // {token}: the student leaves.
    public function api_leave(): ResultClass
    {
        return $this->run(function () {
            DB::table('live_people')->where('token_hash', hash('sha256', Read::raw('token')))->update(['state' => 'out']);

            return $this->ok();
        }, 'LiveClass->api_leave');
    }

    // Names and answers are not kept: a day after the end, or after the last sign of the teacher.
    public static function sweep(): void
    {
        DB::table('live_sessions')->where('end_date', '<', now()->subDay())->orWhere('update_date', '<', now()->subDays(2))->delete();
    }
}
