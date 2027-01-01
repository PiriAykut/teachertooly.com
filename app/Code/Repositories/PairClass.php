<?php

namespace App\Code\Repositories;

use App\Code\Services\Plan;
use App\Code\Services\Sessions;
use App\Code\Services\Visibility;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Code\Tools\Settings;
use App\Models\PairDevices;
use App\Models\PairRooms;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

// Pairing devices and mirroring their screen. Every device has its own code, shown without an
// account. Signed in, a device connects to another's code and manages it: the other one joins
// the manager's room and shows the manager's board, and both send their changes to it. A
// manager may have several; each can be switched off. The phone app joins the other way
// round (no `manage`): it enters the board's room. A device proves who it is with its own id
// and secret.
//
// Every call: {device_id, secret, title?}
class PairClass extends Base
{
    private const MAX_DEVICES = 20;
    private const MAX_KEYS = 3000;
    private const MAX_VALUE = 1500000;
    public const MAX_FILE_KB = 25 * 1024;
    private const MAX_ROOM_BYTES = 200 * 1024 * 1024;

    private function credentials(): ?array
    {
        $key = (string) Read::get('device_id', '');
        $secret = Read::raw('secret');
        if (!preg_match('/^[A-Za-z0-9-]{16,40}$/D', $key) || strlen($secret) < 16 || strlen($secret) > 80) {
            return null;
        }

        return [$key, hash('sha256', $secret)];
    }

    private function account()
    {
        $user = Auth::guard('sanctum')->user();

        return $user && (int) $user->status === 1 ? $user : null;
    }

    private function title(): ?string
    {
        return mb_substr((string) Read::get('title', ''), 0, 60) ?: null;
    }

    private function client(): array
    {
        $client = [
            'user_agent' => mb_substr((string) request()->userAgent(), 0, 300) ?: null,
            'ip' => request()->ip(),
            // Whoever is signed in on the device now; nobody after signing out.
            'user_id' => $this->account()?->id,
        ];
        // The name the device was given by its user; a browser cannot read the computer's own.
        if (request()->has('device_name')) {
            $client['device_name'] = mb_substr(trim((string) Read::get('device_name', '')), 0, 60) ?: null;
        }

        return $client;
    }

    // Notes that the device is still here, and at once when its user or name changes.
    private function heard(PairDevices $device): void
    {
        $device->fill($this->client());
        if ($device->isDirty(['user_id', 'device_name']) || $device->last_seen_date->lt(now()->subSeconds(8))) {
            $device->last_seen_date = now();
            $device->save();
        }
    }

    // The room this device is in now.
    private function member(array $credentials): ?PairDevices
    {
        return PairDevices::current(...$credentials);
    }

    // The row of this device's own room, which holds its code and what it manages.
    private function home(array $credentials): ?PairDevices
    {
        return PairDevices::of(...$credentials)->where('is_owner', true)->first();
    }

    private function enter(PairRooms $room, array $credentials, bool $owner, string $via): PairDevices
    {
        [$key, $hash] = $credentials;
        // One room besides its own.
        if (!$owner) {
            // Moving elsewhere is not being removed from the account's pairing.
            PairDevices::of($key, $hash)->where('room_id', '!=', $room->id)->where('via', 'account')->delete();
            PairDevices::of($key, $hash)->where('room_id', '!=', $room->id)->where('is_owner', false)->update(['status' => 0]);
        }
        $device = PairDevices::firstOrNew(['room_id' => $room->id, 'device_key' => $key]);
        $device->fill($this->client() + [
            'secret_hash' => $hash,
            'title' => $this->title() ?? $device->title,
            'is_owner' => $owner,
            'via' => $via,
            'status' => 1,
            'active' => true,
            'last_seen_date' => now(),
            'create_date' => $device->create_date ?? now(),
        ])->save();

        return $device->setRelation('room', $room);
    }

    private function newRoom(array $credentials): PairDevices
    {
        $user = $this->account();
        // An account keeps one room; further devices of it get an ordinary one.
        $owner = $user && !PairRooms::where('user_id', $user->id)->exists() ? $user->id : null;
        $room = PairRooms::create(['code' => PairRooms::newCode(), 'user_id' => $owner, 'seq' => 0, 'create_date' => now(), 'update_date' => now()]);

        return $this->enter($room, $credentials, true, 'code');
    }

    // Whether this device manages others right now.
    private function manages(?PairDevices $home): bool
    {
        return $home && $home->room->devices()->where('via', 'managed')->where('status', 1)->where('active', true)->exists();
    }

    // Whether someone else manages this device right now.
    private function managedElsewhere(array $credentials, ?int $room = null): bool
    {
        return PairDevices::of(...$credentials)->where('via', 'managed')->where('active', true)
            ->when($room, fn ($q) => $q->where('room_id', '!=', $room))->exists();
    }

    // Whether the room's own device shows a manager's board now, leaving this room off screen.
    private function taken(PairRooms $room): bool
    {
        $owner = $room->devices()->where('is_owner', true)->where('status', 1)->first();

        return $owner && $this->managedElsewhere([$owner->device_key, $owner->secret_hash]);
    }

    // Where a device was heard from last, whichever of its rooms that was.
    private function latest(PairDevices $device): PairDevices
    {
        return PairDevices::where('device_key', $device->device_key)->where('secret_hash', $device->secret_hash)
            ->orderByDesc('last_seen_date')->first();
    }

    private function online(PairDevices $device): bool
    {
        return $device->last_seen_date->gt(now()->subSeconds(20));
    }

    // "app": the phone app, which shows no board; "phone": a phone's browser; else "screen".
    private function kind(PairDevices $device): string
    {
        $agent = (string) $device->user_agent;

        return match (true) {
            (bool) preg_match('/^TeacherTooly|okhttp|CFNetwork/i', $agent) => 'app',
            (bool) preg_match('/iPhone|Mobile/', $agent) && !str_contains($agent, 'iPad') => 'phone',
            default => 'screen',
        };
    }

    // The person and the device behind a row, as last heard from.
    private function identity(PairDevices $seen, ?int $user): array
    {
        $person = $user ? Users::find($user) : null;

        return [
            'person' => $person?->name,
            'email' => $person?->email,
            // What the device is called: the name given on it, else what it reported itself.
            'name' => $seen->device_name ?: PairDevices::where('device_key', $seen->device_key)->where('secret_hash', $seen->secret_hash)->where('is_owner', true)->value('title'),
            'user_agent' => $seen->user_agent,
            'ip' => $seen->ip,
            'online' => $this->online($seen),
        ];
    }

    // What this device is connected to: the account that connected it (or the code owner's),
    // and the device at the other end.
    private function peer(PairDevices $device, ?string $code): ?array
    {
        if ($device->is_owner || !$owner = $device->room->devices()->where('is_owner', true)->first()) {
            return null;
        }
        $seen = $this->latest($owner);

        // With the code the connection was made with.
        return ['code' => $code] + $this->identity($seen, $device->via === 'managed' ? $device->manager_id : $seen->user_id);
    }

    private function view(array $credentials): array
    {
        if (!$device = $this->member($credentials)) {
            return ['room' => null];
        }
        $room = $device->room;
        $home = $this->home($credentials);

        return ['room' => [
            'id' => $room->id,
            // A device's own code stays in view whatever it is connected to.
            'code' => $home?->room->code,
            'is_owner' => $device->is_owner,
            'via' => $device->via,
            'me' => $device->id,
            'role' => $device->views() ? 'view' : 'full',
            'seq' => $room->seq,
            'devices' => $room->devices()->where('status', 1)->orderBy('id')->get()->map(fn (PairDevices $d) => [
                'id' => $d->id,
                'title' => $d->title,
                'is_owner' => $d->is_owner,
                'role' => $d->views() ? 'view' : 'full',
                'online' => $this->online($d),
                // For choosing which device is heard: what it is called, how it came, what it is.
                'name' => $d->device_name,
                'via' => $d->via,
                'kind' => $this->kind($d),
                'last_seen' => $d->last_seen_date->toIso8601String(),
                // Only the code's owner learns what the others are.
                'user_agent' => $device->is_owner ? $d->user_agent : null,
                'ip' => $device->is_owner ? $d->ip : null,
            ]),
            // What is connected to this device's own room, with what is known of each now.
            'targets' => !$home ? [] : $home->room->devices()->where('status', 1)->where('is_owner', false)->orderBy('id')->get()->map(function (PairDevices $d) {
                $seen = $this->latest($d);

                return [
                    'id' => $d->id,
                    // The name given to it here; `name` is what the device is called.
                    'title' => $d->title,
                    'managed' => $d->via === 'managed',
                    'active' => $d->active,
                    'role' => $d->views() ? 'view' : 'full',
                ] + $this->identity($seen, $seen->user_id);
            }),
            // A manager typed this device's code; otherwise it is the other side's code.
            'manager' => $device->via === 'managed' ? $this->peer($device, $home?->room->code) : null,
            // The same, for a device that entered another's code without being managed.
            'host' => $device->via === 'managed' ? null : $this->peer($device, $room->code),
        ]];
    }

    private function run_device(\Closure $work, string $where): ResultClass
    {
        try {
            if (!$credentials = $this->credentials()) {
                return $this->fail('bad_request');
            }

            // A session ended elsewhere: the device is told to sign out.
            $user = $this->account();
            if (request()->bearerToken() && (!$user || Sessions::superseded($user, $user->currentAccessToken()))) {
                return new ResultClass(false, 'login_required', true);
            }
            Sessions::note($this->account()?->currentAccessToken(), $credentials[0]);

            return $work($credentials);
        } catch (\Throwable $th) {
            return $this->error($th, $where);
        }
    }

    // Whether everything this device is linked with is the same account's, so that moving it
    // into the account's room leaves nobody behind. Managing is left as it was set up.
    private function onlyOwn(PairDevices $current, int $user): bool
    {
        if ($current->via === 'managed') {
            return false;
        }
        if (!$current->is_owner) {
            $owner = $current->room->devices()->where('is_owner', true)->first();

            return $owner && (int) $this->latest($owner)->user_id === $user;
        }

        return $current->room->devices()->where('status', 1)->where('is_owner', false)->get()
            ->every(fn (PairDevices $d) => $d->via !== 'managed' && (int) $this->latest($d)->user_id === $user);
    }

    // The account's room, let go when its device is gone and nobody else is in it.
    private function accountRoom(int $user, string $key): ?PairRooms
    {
        $room = PairRooms::where('user_id', $user)->first();
        if (!$room) {
            return null;
        }
        $others = $room->devices()->where('status', 1)->where('device_key', '!=', $key)->get();
        $owner = $room->devices()->where('is_owner', true)->where('status', 1)->first();
        $gone = !$owner || ($owner->device_key !== $key && $this->latest($owner)->last_seen_date->lt(now()->subMinutes(10))
            && !$others->contains(fn (PairDevices $d) => $this->online($d)));
        if (!$gone) {
            return $room;
        }
        $room->devices()->where('via', 'account')->delete();
        $room->update(['user_id' => null]);

        return null;
    }

    // Every device signed in to one account shows the same screen, with no code typed. The
    // first board holds the account's room and the others join it. A `remote` (the phone
    // app) only joins: it has no board of its own to offer.
    private function together(array $credentials, int $user, bool $remote): void
    {
        $current = $this->member($credentials);
        if (!$room = $this->accountRoom($user, $credentials[0])) {
            if ($remote) {
                return;
            }
            if (!$current) {
                $this->newRoom($credentials);
            } elseif ($current->is_owner && $current->room->user_id === null) {
                // Paired before signing in: the account keeps this room from now on.
                $current->room->update(['user_id' => $user]);
            }

            return;
        }
        if ($current && ($current->room_id === $room->id || !$this->onlyOwn($current, $user))) {
            return;
        }
        // A device the owner removed does not come back by itself.
        $removed = $room->devices()->where('device_key', $credentials[0])->where('status', 0)->exists();
        if ($removed || $this->taken($room) || $room->devices()->where('status', 1)->count() >= self::MAX_DEVICES) {
            return;
        }
        // Those that had entered this device's code are the account's own: they follow it.
        $this->home($credentials)?->room->devices()->where('is_owner', false)->delete();
        $this->enter($room, $credentials, false, 'account');
    }

    // {remote?}: the room of this device; a signed in one is brought to its account's room.
    public function api_info(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if ($device = $this->member($credentials)) {
                $this->heard($device);
            }
            if (($user = $this->account()) && Plan::full($user)) {
                $this->together($credentials, $user->id, (bool) Read::get('remote'));
            }

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_info');
    }

    // This device's own room and code, made if it has none.
    public function api_create(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$this->home($credentials)) {
                $this->newRoom($credentials);
            }

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_create');
    }

    // {code, manage?, title?}: signed in devices only. With `manage` the code's device joins
    // this one's room (`title` names it here); without, this device enters the code's room.
    public function api_join(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$user = $this->account()) {
                return $this->fail('login_required');
            }
            if (!Plan::full($user)) {
                return $this->fail('pro_required');
            }
            $code = preg_replace('/\D/', '', (string) Read::get('code', ''));
            $room = strlen($code) === 8 ? PairRooms::where('code', $code)->first() : null;
            $other = $room?->devices()->where('is_owner', true)->where('status', 1)->first();
            if (!$other) {
                return $this->fail('bad_code');
            }
            $manage = (bool) Read::get('manage');
            $current = $this->member($credentials);
            if (!$manage && $current && $current->room_id === $room->id) {
                return $this->ok($this->view($credentials));
            }
            if ($manage && $other->device_key === $credentials[0]) {
                return $this->fail('bad_code');
            }
            // A device that is managing others cannot be connected to.
            if ($this->manages($other->setRelation('room', $room))) {
                return $this->fail('busy');
            }
            if ($manage) {
                return $this->manage($credentials, $other, $user->id);
            }
            // Nor one being managed, entered this way: its own room is not what it shows.
            if ($this->taken($room)) {
                return $this->fail('busy');
            }
            if ($room->devices()->where('status', 1)->count() >= self::MAX_DEVICES) {
                return $this->fail('room_full');
            }
            // The owner moving to another code ends its own pairing; an account's room is kept
            // while other devices are in it.
            if ($current && $current->is_owner && ($current->room->user_id === null || $current->room->devices()->where('status', 1)->count() === 1)) {
                $current->room->delete();
            }
            $this->enter($room, $credentials, false, 'code');

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_join');
    }

    // What to call a newly connected device when nobody typed a name: the name given on it,
    // else its system and browser, numbered when that is taken. The owner may rename it.
    private function nameFor(PairDevices $other, PairRooms $room): ?string
    {
        $agent = (string) $other->user_agent;
        $first = fn (array $known) => collect($known)->first(fn (string $found) => preg_match($found, $agent));
        $kind = fn (array $known) => array_search($first($known), $known, true) ?: null;
        $name = $other->device_name ?: implode(' · ', array_filter([
            $kind(['Android' => '/Android/', 'iOS' => '/iPhone|iPad/', 'Windows' => '/Windows/', 'macOS' => '/Mac OS X/', 'ChromeOS' => '/CrOS/', 'Linux' => '/Linux/']),
            $kind(['Edge' => '/Edg\//', 'Opera' => '/OPR\//', 'Samsung' => '/SamsungBrowser\//', 'Firefox' => '/Firefox\//', 'Chrome' => '/Chrome\//', 'Safari' => '/Safari\//']),
        ])) ?: $other->title;
        if (!$name) {
            return null;
        }
        $taken = $room->devices()->where('status', 1)->where('device_key', '!=', $other->device_key)->pluck('title')->all();
        for ($next = $name, $n = 2; in_array($next, $taken, true); $n++) {
            $next = "$name $n";
        }

        return $next;
    }

    private function manage(array $credentials, PairDevices $other, int $user): ResultClass
    {
        if ($this->managedElsewhere($credentials)) {
            return $this->fail('managed');
        }
        $home = $this->home($credentials) ?? $this->newRoom($credentials);
        $theirs = [$other->device_key, $other->secret_hash];
        if ($this->managedElsewhere($theirs, $home->room_id)) {
            return $this->fail('busy');
        }
        $link = PairDevices::firstOrNew(['room_id' => $home->room_id, 'device_key' => $other->device_key]);
        if ((!$link->exists || !$link->status) && $home->room->devices()->where('status', 1)->count() >= self::MAX_DEVICES) {
            return $this->fail('room_full');
        }
        DB::transaction(function () use ($credentials, $theirs, $home, $other, $link, $user) {
            // The manager shows its own board, not one it had joined.
            PairDevices::of(...$credentials)->where('via', 'account')->delete();
            PairDevices::of(...$theirs)->where('via', 'account')->delete();
            PairDevices::of(...$credentials)->where('is_owner', false)->update(['status' => 0]);
            PairDevices::of(...$theirs)->where('is_owner', false)->where('room_id', '!=', $home->room_id)->update(['status' => 0]);
            // What the other device had shared from its own room is not brought back later.
            $other->room->states()->delete();
            $link->fill([
                'secret_hash' => $other->secret_hash,
                'title' => $this->title() ?? $link->title ?? $this->nameFor($other, $home->room),
                'is_owner' => false,
                'via' => 'managed',
                'status' => 1,
                'active' => true,
                'manager_id' => $user,
                'user_agent' => $other->user_agent,
                'ip' => $other->ip,
                'device_name' => $other->device_name,
                'user_id' => $other->user_id,
                'last_seen_date' => $other->last_seen_date,
                'create_date' => $link->create_date ?? now(),
            ])->save();
        });

        return $this->ok($this->view($credentials));
    }

    // {id, active}: switches a managed device on or off.
    public function api_active(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$home = $this->home($credentials)) {
                return $this->fail('not_paired');
            }
            $link = $home->room->devices()->where('id', (int) Read::get('id', 0))->where('via', 'managed')->where('status', 1)->first();
            if (!$link) {
                return $this->fail('forbidden');
            }
            $active = (bool) Read::get('active');
            if ($active) {
                if (!$this->account()) {
                    return $this->fail('login_required');
                }
                if (!Plan::full($this->account())) {
                    return $this->fail('pro_required');
                }
                if ($this->managedElsewhere($credentials)) {
                    return $this->fail('managed');
                }
                $theirs = [$link->device_key, $link->secret_hash];
                if ($this->managedElsewhere($theirs, $home->room_id) || $this->manages($this->home($theirs))) {
                    return $this->fail('busy');
                }
            }
            $link->update(['active' => $active]);

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_active');
    }

    // Disconnects everything from this device's own room; its code stays.
    public function api_release(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            $this->home($credentials)?->room->devices()->where('is_owner', false)->update(['status' => 0]);

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_release');
    }

    // {id?, title}: a device's own title; the owner may name any device in its room.
    public function api_rename(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$device = $this->member($credentials)) {
                return $this->fail('not_paired');
            }
            $id = (int) Read::get('id', $device->id);
            $home = $this->home($credentials);
            if ($id === $device->id) {
                $device->update(['title' => $this->title()]);
            } elseif (!$home || !$home->room->devices()->where('id', $id)->exists()) {
                return $this->fail('forbidden');
            } else {
                $home->room->devices()->where('id', $id)->update(['title' => $this->title()]);
            }

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_rename');
    }

    // {id, role: full|view}: the owner makes a device a screen that only shows the lesson.
    public function api_role(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            $home = $this->home($credentials);
            $id = (int) Read::get('id', 0);
            $role = Read::get('role');
            if (!$home || $id === $home->id || !in_array($role, ['full', 'view'], true) || !$home->room->devices()->where('id', $id)->update(['role' => $role])) {
                return $this->fail('forbidden');
            }

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_role');
    }

    // {id}: the owner removes another device.
    public function api_remove(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$this->member($credentials)) {
                return $this->fail('not_paired');
            }
            $home = $this->home($credentials);
            $id = (int) Read::get('id', 0);
            if (!$home || $id === $home->id) {
                return $this->fail('forbidden');
            }
            $home->room->devices()->where('id', $id)->update(['status' => 0]);

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_remove');
    }

    // The owner gets a new code; every other device is unpaired.
    public function api_new_code(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$this->member($credentials)) {
                return $this->fail('not_paired');
            }
            if (!$home = $this->home($credentials)) {
                return $this->fail('forbidden');
            }
            DB::transaction(function () use ($home) {
                $home->room->devices()->where('id', '!=', $home->id)->update(['status' => 0]);
                $home->room->update(['code' => PairRooms::newCode(), 'update_date' => now()]);
            });

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_new_code');
    }

    // Leaving what this device is in; when the owner leaves its own room, the pairing ends.
    public function api_leave(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if ($device = $this->member($credentials)) {
                if ($device->is_owner) {
                    $device->room->delete();
                } elseif ($device->via === 'account') {
                    // Left by choice: not brought back until the next sign-in.
                    $device->update(['status' => 0]);
                } else {
                    // Leaving by choice is not being removed: joining again is open.
                    $device->delete();
                }
            }

            return $this->ok($this->view($credentials));
        }, 'PairClass->api_leave');
    }

    // multipart {file}: a PDF for the room's board. Shared entries are too small for it, so
    // they carry only the name given back here.
    public function api_upload(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$device = $this->member($credentials)) {
                return $this->fail('not_paired');
            }
            if ($device->views()) {
                return $this->fail('forbidden');
            }
            $file = request()->file('file');
            // PHP drops a file larger than its own limit before it gets here.
            if (!$file || !$file->isValid() || $file->getSize() > self::MAX_FILE_KB * 1024) {
                return $this->fail('too_large');
            }
            $head = file_get_contents($file->getRealPath(), false, null, 0, 5);
            // PowerPoint, Word and Excel files are zip files; the sent name says which.
            $office = strtolower($file->getClientOriginalExtension());
            $kind = $head === '%PDF-' ? 'pdf' : (str_starts_with($head, "PK\x03\x04") ? (in_array($office, ['docx', 'xlsx'], true) ? $office : 'pptx') : null);
            if (!$kind) {
                return $this->fail('bad_file');
            }
            $room = $device->room;
            if ($room->fileBytes() + $file->getSize() > self::MAX_ROOM_BYTES) {
                $room->pruneFiles();
                if ($room->fileBytes() + $file->getSize() > self::MAX_ROOM_BYTES) {
                    return $this->fail('too_large');
                }
            }
            $name = Str::random(40) . ".$kind";
            if (!$file->storeAs($room->folder(), $name, 'local')) {
                return $this->fail('failed');
            }

            return $this->ok(['file' => $name]);
        }, 'PairClass->api_upload');
    }

    // {file}: its contents, for a device of the same room only.
    public function api_file(): ResultClass|StreamedResponse
    {
        $found = null;
        $result = $this->run_device(function (array $credentials) use (&$found) {
            if (!$device = $this->member($credentials)) {
                return $this->fail('not_paired');
            }
            $name = (string) Read::get('file', '');
            $path = $device->room->folder() . '/' . $name;
            if (!preg_match('/^[A-Za-z0-9]{40}\.(pdf|pptx|docx|xlsx)$/D', $name) || !Storage::disk('local')->exists($path)) {
                return $this->fail('not_found');
            }
            $found = $path;

            return $this->ok();
        }, 'PairClass->api_file');

        return $found ? Storage::disk('local')->response($found, null, ['Content-Type' => str_ends_with($found, '.pdf') ? 'application/pdf' : 'application/octet-stream', 'X-Content-Type-Options' => 'nosniff', 'Content-Security-Policy' => "sandbox; default-src 'none'"]) : $result;
    }

    // Whose account an attendance taken on this device belongs to. A board connected by a
    // teacher: that teacher's. A signed-in device: its own. A board whose code a signed-in
    // teacher entered (the phone app): the first such teacher's.
    private function keeper(PairDevices $device): ?Users
    {
        if ($device->via === 'managed') {
            $id = $device->manager_id;
        } else {
            $id = $this->account()?->id ?? (!$device->is_owner ? null : $device->room->devices()
                ->where('status', 1)->where('is_owner', false)->where('via', '!=', 'managed')
                ->whereNotNull('user_id')->orderBy('id')->value('user_id'));
        }
        $user = $id ? Users::find($id) : null;

        return $user && (int) $user->status === 1 ? $user : null;
    }

    // {action: list|save|delete, ...as /api/attendance, /api/aquarium or /api/badges}: a paired board needs
    // no sign-in of its own. `list` gives one class only (the one asked for, else the
    // teacher's active one) and says whose account it is.
    public function api_attendance(): ResultClass
    {
        return $this->classDays(AttendanceClass::class, 'PairClass->api_attendance');
    }

    public function api_aquarium(): ResultClass
    {
        return $this->classDays(AquariumClass::class, 'PairClass->api_aquarium');
    }

    public function api_badges(): ResultClass
    {
        return $this->classDays(BadgesClass::class, 'PairClass->api_badges');
    }

    private function classDays(string $records, string $where): ResultClass
    {
        return $this->run_device(function (array $credentials) use ($records) {
            $device = $this->member($credentials);
            $keeper = $device ? $this->keeper($device) : null;
            $action = (string) Read::get('action', '');
            if ($action === 'list') {
                if (!$keeper) {
                    return $this->ok(['account' => null, 'class' => null, 'days' => []]);
                }
                $classes = $keeper->classrooms()->get();
                $asked = (string) Read::get('class_id', '');
                $class = $asked !== '' ? $classes->firstWhere('uid', $asked) : $classes->firstWhere('is_active', true);

                return $this->ok([
                    'account' => $keeper->name ?: $keeper->email,
                    'class' => $class ? ['id' => $class->uid, 'name' => $class->name] : null,
                    'days' => (new $records($keeper))->days($class?->uid ?? ($asked ?: 'board')),
                ]);
            }
            if (!$keeper) {
                return $this->fail('login_required');
            }
            $store = new $records($keeper);

            return match ($action) {
                'save' => $store->api_save(),
                'delete' => $store->api_delete(),
                default => $this->fail('bad_request'),
            };
        }, $where);
    }

    // {action: list|get|save|delete|upload|file, ...as /api/lessonplans}: a board without a
    // sign-in shows the plans of the teacher it is paired with.
    public function api_lessonplans(): ResultClass|StreamedResponse
    {
        $file = null;
        $result = $this->run_device(function (array $credentials) use (&$file) {
            $device = $this->member($credentials);
            $keeper = $device ? $this->keeper($device) : null;
            $action = (string) Read::get('action', '');
            if (!$keeper) {
                return $action === 'list' ? $this->ok(['plans' => [], 'account' => null]) : $this->fail('login_required');
            }
            if (!in_array($action, ['list', 'get', 'save', 'delete', 'upload', 'file'], true)) {
                return $this->fail('bad_request');
            }
            $answer = (new LessonPlansClass($keeper))->{"api_$action"}();
            if ($answer instanceof StreamedResponse) {
                $file = $answer;

                return $this->ok();
            }

            return $answer;
        }, 'PairClass->api_lessonplans');

        return $file ?? $result;
    }

    // Pairing is Pro: one of those in the room (or who manages it) has it. A device alone
    // with its code is not paired yet.
    private function paid(PairRooms $room): bool
    {
        if (!Plan::active()) {
            return true;
        }
        $devices = $room->devices()->where('status', 1)->get();
        if ($devices->count() < 2) {
            return true;
        }
        $ids = $devices->pluck('user_id')->merge($devices->pluck('manager_id'))->filter()->unique();

        return Users::whereIn('id', $ids)->get()->contains(fn (Users $user) => $user->isPro());
    }

    // {since, changes?: [{key, value: string|null}]}: sends this device's changes and
    // answers with what the others changed after `since`.
    public function api_sync(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            $validator = Validator::make(request()->all(), [
                'since' => ['required', 'integer', 'min:0'],
                'changes' => ['nullable', 'array', 'max:200'],
                'changes.*.key' => ['required', 'string', 'max:80', 'regex:/^[a-z]+(:[A-Za-z0-9_-]+)?$/D'],
                'changes.*.value' => ['present', 'nullable', 'string', 'max:' . self::MAX_VALUE],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            if (!$device = $this->member($credentials)) {
                return $this->fail('not_paired');
            }
            $room = $device->room;
            // Pro ran out for everyone who made this pairing: the others are let go.
            if (!$this->paid($room)) {
                $room->devices()->where('is_owner', false)->delete();

                return $this->fail('not_paired');
            }
            // Connected or disconnected meanwhile: these changes belong to the other room.
            if (Read::get('room') && (int) Read::get('room') !== $room->id) {
                return $this->fail('room_changed');
            }
            // Strings must stay exactly as sent: middleware would turn '' into null.
            $changes = $device->views() ? [] : array_filter(
                request()->input('changes', []),
                fn (array $change) => $change['value'] === null || Visibility::entry($change['key'], $change['value']),
            );
            if ($changes) {
                $room = DB::transaction(function () use ($room, $device, $changes) {
                    $locked = PairRooms::lockForUpdate()->find($room->id);
                    $count = $locked->states()->count();
                    foreach ($changes as $change) {
                        $state = $locked->states()->firstOrNew(['state_key' => $change['key']]);
                        if (!$state->exists && ++$count > self::MAX_KEYS) {
                            continue;
                        }
                        $state->fill(['value' => $change['value'] ?? null, 'seq' => ++$locked->seq, 'device_id' => $device->id])->save();
                    }
                    $locked->update_date = now();
                    $locked->save();

                    return $locked;
                });
            }
            $this->heard($device);

            $since = (int) Read::get('since', 0);
            // A device does not need its own changes back, except when it starts over.
            $query = $room->states()->where('seq', '>', $since)->orderBy('seq')->limit(100);
            if ($since > 0 && !Read::get('all')) {
                $query->where('device_id', '!=', $device->id);
            }
            // What the teacher alone sees, and the remote's own traffic, stay off a viewing screen.
            if ($device->views()) {
                foreach (['priv:%', 'cmd:%', 'remote:%', 'ack:%'] as $own) {
                    $query->where('state_key', 'not like', $own);
                }
            }
            $rows = $query->get();
            $more = $rows->count() === 100;

            return $this->ok([
                'seq' => $more ? $rows->last()->seq : $room->seq,
                'more' => $more,
                'socket' => Settings::socketUrl(),
                // The admin's switches have changed when this is higher than what the device knows.
                'tools' => Visibility::shown()['rev'],
                'role' => $device->views() ? 'view' : 'full',
                'now' => (int) round(microtime(true) * 1000),
                // Joined to a board that is being managed meanwhile: it shows this later.
                'away' => !$device->is_owner && $device->via !== 'managed' && $this->taken($room),
                'changes' => $rows->map(fn ($row) => ['key' => $row->state_key, 'value' => $row->value])->values(),
            ]);
        }, 'PairClass->api_sync');
    }
}
