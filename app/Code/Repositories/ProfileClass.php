<?php

namespace App\Code\Repositories;

use App\Code\Services\Sessions;
use App\Code\Tools\General;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\auth\Users;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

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

    // multipart {file}: the profile picture, already made small by the browser.
    public function api_avatar(): ResultClass
    {
        try {
            $validator = Validator::make(request()->all(), [
                'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:512', 'dimensions:max_width=1024,max_height=1024'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $disk = Storage::disk('local');
            $folder = $this->user()->avatarFolder();
            $old = $disk->files($folder);
            if (!request()->file('file')->storeAs($folder, Str::random(40), 'local')) {
                return $this->fail('failed');
            }
            $disk->delete($old);

            return $this->info();
        } catch (\Throwable $th) {
            return $this->error($th, 'ProfileClass->api_avatar');
        }
    }

    public function api_avatar_delete(): ResultClass
    {
        try {
            Storage::disk('local')->deleteDirectory($this->user()->avatarFolder());

            return $this->info();
        } catch (\Throwable $th) {
            return $this->error($th, 'ProfileClass->api_avatar_delete');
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
            $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->get()->each(fn ($token) => Sessions::end($token));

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
