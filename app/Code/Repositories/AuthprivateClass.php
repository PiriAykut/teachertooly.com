<?php

namespace App\Code\Repositories;

use App\Code\Services\Sessions;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\PairDevices;
use Laravel\Sanctum\PersonalAccessToken;

class AuthprivateClass extends Base
{
    // Signs this device out.
    public function api_logout(): ResultClass
    {
        try {
            Sessions::end($this->user()->currentAccessToken());

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AuthprivateClass->api_logout');
        }
    }

    // Where the account is signed in now; the admin panel's own sign-ins are not listed.
    public function api_sessions(): ResultClass
    {
        try {
            $current = $this->user()->currentAccessToken();
            Sessions::note($current);
            $tokens = $this->user()->tokens()->where('name', '!=', 'admin-panel')->orderByDesc('last_used_at')->get();

            return $this->ok(['sessions' => $tokens->map(function (PersonalAccessToken $token) use ($current) {
                $device = $token->device_key
                    ? PairDevices::where('device_key', $token->device_key)->orderByDesc('last_seen_date')->first()
                    : null;

                return [
                    'id' => $token->id,
                    'current' => $token->id === $current->id,
                    // The name the device was given, and the system the sign-in said it was.
                    'name' => $device?->device_name,
                    'platform' => $token->name,
                    'user_agent' => $token->user_agent,
                    'ip' => $token->ip,
                    'last_used' => ($token->last_used_at ?? $token->created_at)?->toIso8601String(),
                    'created' => $token->created_at?->toIso8601String(),
                ];
            })->values()]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AuthprivateClass->api_sessions');
        }
    }

    // {id}: signs another device of this account out.
    public function api_end(): ResultClass
    {
        try {
            $token = $this->user()->tokens()->where('name', '!=', 'admin-panel')->where('id', (int) Read::get('id', 0))->first();
            if (!$token || $token->id === $this->user()->currentAccessToken()->id) {
                return $this->fail('not_found');
            }
            Sessions::end($token);

            return $this->api_sessions();
        } catch (\Throwable $th) {
            return $this->error($th, 'AuthprivateClass->api_end');
        }
    }
}
