<?php

namespace App\Code\Repositories;

use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

// Signing in to the admin panel: e-mail and password only (no Google, no registering).
class AdminauthClass extends Base
{
    private const HOURS = 12;

    public function api_login(): ResultClass
    {
        try {
            $email = Read::email();
            $user = Users::where('email', $email)->where('status', Users::STATUS_ACTIVE)->first();
            // A wrong password and a teacher's account answer the same.
            if (!Hash::check(Read::raw('password'), $user->password ?? Hash::make('x')) || !$user || !$user->isAdmin()) {
                Log::warning('admin sign-in refused', ['email' => $email, 'ip' => request()->ip()]);

                return $this->fail('wrong_login');
            }
            $user->tokens()->where('expires_at', '<', now())->delete();
            $token = $user->createToken('admin-panel', [Users::PANEL], now()->addHours(self::HOURS))->plainTextToken;
            Log::info('admin sign-in', ['email' => $email, 'ip' => request()->ip()]);

            return $this->ok(['token' => $token, 'user' => ['id' => $user->id, 'email' => $user->email, 'name' => $user->name]]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminauthClass->api_login');
        }
    }
}
