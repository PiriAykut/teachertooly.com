<?php

namespace App\Code\Repositories;

use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Code\Tools\Settings;
use App\Models\PairDevices;
use App\Models\PairRooms;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

// Pairing devices and mirroring their screen. No account is needed: a device proves who it
// is with its own id and secret. With an account, the room belongs to it, and every device
// signed in to it joins by itself.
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
        return ['user_agent' => mb_substr((string) request()->userAgent(), 0, 300) ?: null, 'ip' => request()->ip()];
    }

    // The room this device is in now.
    private function member(array $credentials): ?PairDevices
    {
        [$key, $hash] = $credentials;

        return PairDevices::with('room')->where('device_key', $key)->where('secret_hash', $hash)->where('status', 1)->first();
    }

    private function enter(PairRooms $room, array $credentials, bool $owner, string $via): PairDevices
    {
        [$key, $hash] = $credentials;
        // One room at a time.
        PairDevices::where('device_key', $key)->where('secret_hash', $hash)->where('room_id', '!=', $room->id)->update(['status' => 0]);
        $device = PairDevices::firstOrNew(['room_id' => $room->id, 'device_key' => $key]);
        $device->fill($this->client() + [
            'secret_hash' => $hash,
            'title' => $this->title() ?? $device->title,
            'is_owner' => $owner,
            'via' => $via,
            'status' => 1,
            'last_seen_date' => now(),
            'create_date' => $device->create_date ?? now(),
        ])->save();

        return $device->setRelation('room', $room);
    }

    private function view(?PairDevices $device): array
    {
        if (!$device) {
            return ['room' => null];
        }
        $room = $device->room;

        return ['room' => [
            'id' => $room->id,
            // Only the owner hands the code out.
            'code' => $device->is_owner ? $room->code : null,
            'is_owner' => $device->is_owner,
            'via' => $device->via,
            'me' => $device->id,
            'seq' => $room->seq,
            'devices' => $room->devices()->where('status', 1)->orderBy('id')->get()->map(fn (PairDevices $d) => [
                'id' => $d->id,
                'title' => $d->title,
                'is_owner' => $d->is_owner,
                'online' => $d->last_seen_date->gt(now()->subSeconds(20)),
                'last_seen' => $d->last_seen_date->toIso8601String(),
                // Only the code's owner learns what the others are.
                'user_agent' => $device->is_owner ? $d->user_agent : null,
                'ip' => $device->is_owner ? $d->ip : null,
            ]),
        ]];
    }

    private function run_device(\Closure $work, string $where): ResultClass
    {
        try {
            if (!$credentials = $this->credentials()) {
                return $this->fail('bad_request');
            }

            return $work($credentials);
        } catch (\Throwable $th) {
            return $this->error($th, $where);
        }
    }

    // The room of this device; a signed in device joins its account's room.
    public function api_info(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            $device = $this->member($credentials);
            if ($user = $this->account()) {
                $room = PairRooms::where('user_id', $user->id)->first();
                if ($device && !$room && $device->is_owner && $device->room->user_id === null) {
                    // Paired before signing in: the account keeps this room from now on.
                    $device->room->update(['user_id' => $user->id]);
                } elseif (!$device && $room) {
                    // A device the owner removed does not come back by itself.
                    $removed = $room->devices()->where('device_key', $credentials[0])->where('status', 0)->exists();
                    if (!$removed && $room->devices()->where('status', 1)->count() < self::MAX_DEVICES) {
                        $device = $this->enter($room, $credentials, false, 'account');
                    }
                }
            }

            return $this->ok($this->view($device));
        }, 'PairClass->api_info');
    }

    // A new room with this device as the owner of its code.
    public function api_create(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if ($device = $this->member($credentials)) {
                return $this->ok($this->view($device));
            }
            $user = $this->account();
            $room = $user ? PairRooms::where('user_id', $user->id)->first() : null;
            if ($room) {
                return $this->ok($this->view($this->enter($room, $credentials, false, 'account')));
            }
            $room = PairRooms::create(['code' => PairRooms::newCode(), 'user_id' => $user?->id, 'seq' => 0, 'create_date' => now(), 'update_date' => now()]);

            return $this->ok($this->view($this->enter($room, $credentials, true, 'code')));
        }, 'PairClass->api_create');
    }

    // {code}
    public function api_join(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            $code = preg_replace('/\D/', '', (string) Read::get('code', ''));
            $room = strlen($code) === 8 ? PairRooms::where('code', $code)->first() : null;
            if (!$room) {
                return $this->fail('bad_code');
            }
            $current = $this->member($credentials);
            if ($current && $current->room_id === $room->id) {
                return $this->ok($this->view($current));
            }
            if ($room->devices()->where('status', 1)->count() >= self::MAX_DEVICES) {
                return $this->fail('room_full');
            }

            // The owner moving to another code ends its own pairing; an account's room is kept
            // while other devices are in it.
            if ($current && $current->is_owner && ($current->room->user_id === null || $current->room->devices()->where('status', 1)->count() === 1)) {
                $current->room->delete();
            }

            return $this->ok($this->view($this->enter($room, $credentials, false, 'code')));
        }, 'PairClass->api_join');
    }

    // {id?, title}: a device's own title; the owner may name any device.
    public function api_rename(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$device = $this->member($credentials)) {
                return $this->fail('not_paired');
            }
            $id = (int) Read::get('id', $device->id);
            if ($id !== $device->id && !$device->is_owner) {
                return $this->fail('forbidden');
            }
            $device->room->devices()->where('id', $id)->update(['title' => $this->title()]);

            return $this->ok($this->view($device->refresh()->load('room')));
        }, 'PairClass->api_rename');
    }

    // {id}: the owner removes another device.
    public function api_remove(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$device = $this->member($credentials)) {
                return $this->fail('not_paired');
            }
            $id = (int) Read::get('id', 0);
            if (!$device->is_owner || $id === $device->id) {
                return $this->fail('forbidden');
            }
            $device->room->devices()->where('id', $id)->update(['status' => 0]);

            return $this->ok($this->view($device));
        }, 'PairClass->api_remove');
    }

    // The owner gets a new code; every other device is unpaired.
    public function api_new_code(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if (!$device = $this->member($credentials)) {
                return $this->fail('not_paired');
            }
            if (!$device->is_owner) {
                return $this->fail('forbidden');
            }
            DB::transaction(function () use ($device) {
                $device->room->devices()->where('id', '!=', $device->id)->update(['status' => 0]);
                $device->room->update(['code' => PairRooms::newCode(), 'update_date' => now()]);
            });

            return $this->ok($this->view($device));
        }, 'PairClass->api_new_code');
    }

    // Leaving; when the owner leaves, the whole pairing ends.
    public function api_leave(): ResultClass
    {
        return $this->run_device(function (array $credentials) {
            if ($device = $this->member($credentials)) {
                if ($device->is_owner) {
                    $device->room->delete();
                } else {
                    // Leaving by choice is not being removed: joining again is open.
                    $device->delete();
                }
            }

            return $this->ok(['room' => null]);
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
            $file = request()->file('file');
            // PHP drops a file larger than its own limit before it gets here.
            if (!$file || !$file->isValid() || $file->getSize() > self::MAX_FILE_KB * 1024) {
                return $this->fail('too_large');
            }
            if (file_get_contents($file->getRealPath(), false, null, 0, 5) !== '%PDF-') {
                return $this->fail('bad_file');
            }
            $room = $device->room;
            if ($room->fileBytes() + $file->getSize() > self::MAX_ROOM_BYTES) {
                $room->pruneFiles();
                if ($room->fileBytes() + $file->getSize() > self::MAX_ROOM_BYTES) {
                    return $this->fail('too_large');
                }
            }
            $name = Str::random(40) . '.pdf';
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
            if (!preg_match('/^[A-Za-z0-9]{40}\.pdf$/D', $name) || !Storage::disk('local')->exists($path)) {
                return $this->fail('not_found');
            }
            $found = $path;

            return $this->ok();
        }, 'PairClass->api_file');

        return $found ? Storage::disk('local')->response($found, null, ['Content-Type' => 'application/pdf']) : $result;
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
            // Strings must stay exactly as sent: middleware would turn '' into null.
            $changes = request()->input('changes', []);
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
            if ($device->last_seen_date->lt(now()->subSeconds(8))) {
                $device->update(['last_seen_date' => now()] + $this->client());
            }

            $since = (int) Read::get('since', 0);
            // A device does not need its own changes back, except when it starts over.
            $query = $room->states()->where('seq', '>', $since)->orderBy('seq')->limit(100);
            if ($since > 0 && !Read::get('all')) {
                $query->where('device_id', '!=', $device->id);
            }
            $rows = $query->get();
            $more = $rows->count() === 100;

            return $this->ok([
                'seq' => $more ? $rows->last()->seq : $room->seq,
                'more' => $more,
                'socket' => Settings::socketUrl(),
                'now' => (int) round(microtime(true) * 1000),
                'changes' => $rows->map(fn ($row) => ['key' => $row->state_key, 'value' => $row->value])->values(),
            ]);
        }, 'PairClass->api_sync');
    }
}
