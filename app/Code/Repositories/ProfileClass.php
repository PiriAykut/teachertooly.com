<?php

namespace App\Code\Repositories;

use App\Code\Tools\General;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\auth\Users;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class ProfileClass extends Base
{
    private function info(): ResultClass
    {
        return $this->ok(['user' => $this->user()->toApi()]);
    }

    public function api_info(): ResultClass
    {
        try {
            return $this->info();
        } catch (\Throwable $th) {
            return $this->error($th, 'ProfileClass->api_info');
        }
    }

    // {name?, locale?}: only what was sent is changed.
    public function api_save(): ResultClass
    {
        try {
            $user = $this->user();
            if (Read::has('name')) {
                $user->name = mb_substr((string) Read::get('name', ''), 0, 80) ?: null;
            }
            if (Read::has('locale')) {
                $user->langcode = mb_substr((string) Read::get('locale', 'en'), 0, 8);
            }
            $user->update_date = now();
            $user->save();

            return $this->info();
        } catch (\Throwable $th) {
            return $this->error($th, 'ProfileClass->api_save');
        }
    }

    // {email, current_password}: the address signed in with.
    public function api_email(): ResultClass
    {
        try {
            $user = $this->user();
            if (!Hash::check(Read::raw('current_password'), $user->password)) {
                return $this->fail('wrong_password');
            }
            $email = Read::email();
            if (!General::MailControl($email)) {
                return $this->fail('bad_email');
            }
            if (Users::where('email', $email)->where('id', '!=', $user->id)->exists()) {
                return $this->fail('email_taken');
            }
            // A reset link sent to the old address must not work any more.
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            $user->email = $email;
            $user->approve_date = null;
            $user->update_date = now();
            $user->save();

            return $this->info();
        } catch (\Throwable $th) {
            return $this->error($th, 'ProfileClass->api_email');
        }
    }

    public function api_password(): ResultClass
    {
        try {
            $user = $this->user();
            if (!Hash::check(Read::raw('current_password'), $user->password)) {
                return $this->fail('wrong_password');
            }
            if (!General::PasswordControl(Read::raw('password'))) {
                return $this->fail('weak_password');
            }
            $user->password = Read::raw('password');
            $user->update_date = now();
            $user->save();
            // Every other device is signed out; this one stays in.
            $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'ProfileClass->api_password');
        }
    }

    // "I want Pro", kept on the account for the admin to see.
    public function api_pro_request(): ResultClass
    {
        try {
            $user = $this->user();
            if (!$user->isPro() && $user->pro_requested_date === null) {
                $user->pro_requested_date = now();
                $user->save();
            }

            return $this->info();
        } catch (\Throwable $th) {
            return $this->error($th, 'ProfileClass->api_pro_request');
        }
    }

    // Removes the account and everything stored for it.
    public function api_delete(): ResultClass
    {
        try {
            $this->user()->erase();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'ProfileClass->api_delete');
        }
    }
}
