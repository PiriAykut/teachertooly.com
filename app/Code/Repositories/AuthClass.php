<?php

namespace App\Code\Repositories;

use App\Code\Services\ClientOrigin;
use App\Code\Services\ClientTime;
use App\Code\Services\Plan;
use App\Code\Services\Sessions;
use App\Code\Services\NewUserNotice;
use App\Code\Services\OrderService;
use App\Code\Tools\General;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Mail\ResetPasswordMail;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

// Accounts with an e-mail address and a password. Signing in answers with a token.
class AuthClass extends Base
{
    private function general_login(Users $user): ResultClass
    {
        $user->last_login_date = now();
        $user->last_seen_date = now();
        $user->last_ip = request()->ip();
        // Where the teacher is now, kept with the account for the panel.
        $place = ClientOrigin::place($user->last_ip, ClientTime::valid(request()->header('X-Timezone')));
        $user->country_code = $place['country_code'] ?? $user->country_code;
        $user->city = $place['city'] ?? $user->city;
        $user->save();
        $token = $user->createToken(mb_substr((string) Read::get('device', 'browser'), 0, 64));
        Sessions::note($token->accessToken);
        // Without Pro an account is signed in on one device only: the last one.
        if (!Plan::full($user)) {
            Sessions::endOthers($user, $token->accessToken->id);
        }

        return $this->ok(['token' => $token->plainTextToken, 'user' => $user->toApi()]);
    }

    public function api_register(): ResultClass
    {
        try {
            $email = Read::email();
            if (!General::MailControl($email)) {
                return $this->fail('bad_email');
            }
            if (!General::PasswordControl(Read::raw('password'))) {
                return $this->fail('weak_password');
            }
            if (Users::where('email', $email)->exists()) {
                return $this->fail('email_taken');
            }
            $user = Users::add($email, Read::raw('password'), (string) Read::get('name', ''), (string) Read::get('locale', 'en'));
            NewUserNotice::send($user, 'form');
            Plan::trial($user);
            OrderService::claim($user);

            return $this->general_login($user);
        } catch (\Throwable $th) {
            return $this->error($th, 'AuthClass->api_register');
        }
    }

    public function api_login(): ResultClass
    {
        try {
            $user = Users::where('email', Read::email())->where('status', Users::STATUS_ACTIVE)->first();
            // Whether the account exists is never told apart.
            // A missing account is hashed against too, so the time taken does not tell it apart.
            if (!Hash::check(Read::raw('password'), $user->password ?? Hash::make('x')) || !$user) {
                return $this->fail('wrong_login');
            }

            return $this->general_login($user);
        } catch (\Throwable $th) {
            return $this->error($th, 'AuthClass->api_login');
        }
    }

    // {credential, locale?, device?}: the ID token that Google's button gives the page. Google
    // checks the signature; this checks it was made for this site and the address is verified.
    // An existing account with that address signs in, otherwise one is made (with a password
    // nobody knows; "forgot password" sets one).
    public function api_google(): ResultClass
    {
        try {
            $client = (string) config('project.google_client_id');
            $credential = Read::raw('credential');
            if ($client === '' || $credential === '' || mb_strlen($credential) > 4096) {
                return $this->fail('bad_request');
            }
            $answer = Http::timeout(8)->get('https://oauth2.googleapis.com/tokeninfo', ['id_token' => $credential]);
            $info = $answer->successful() ? $answer->json() : null;
            if (!is_array($info) || ($info['aud'] ?? null) !== $client
                || !in_array($info['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)
                || (int) ($info['exp'] ?? 0) < time()
                || filter_var($info['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN) !== true) {
                return $this->fail('google_failed');
            }
            $email = mb_strtolower(trim((string) ($info['email'] ?? '')));
            if (!General::MailControl($email)) {
                return $this->fail('bad_email');
            }
            $user = Users::where('email', $email)->first();
            if ($user && $user->status !== Users::STATUS_ACTIVE) {
                return $this->fail('google_failed');
            }
            if (!$user) {
                $user = Users::add($email, Str::random(40), (string) ($info['name'] ?? ''), (string) Read::get('locale', 'en'));
                NewUserNotice::send($user, 'google');
                Plan::trial($user);
                OrderService::claim($user);
            }
            $user->approve_date ??= now();

            return $this->general_login($user);
        } catch (\Throwable $th) {
            return $this->error($th, 'AuthClass->api_google');
        }
    }

    // The mobile app asks for the client ID, so it is set in one place only (it is not a secret).
    public function api_google_client(): ResultClass
    {
        return $this->ok(['client_id' => (string) config('project.google_client_id')]);
    }

    // Always answers the same, so nobody can find out which addresses have accounts.
    public function api_forgot(): ResultClass
    {
        try {
            $user = Users::where('email', Read::email())->where('status', Users::STATUS_ACTIVE)->first();
            if ($user) {
                $token = Password::broker()->createToken($user);
                $link = rtrim(config('project.site_url'), '/') . '/reset-password?' . http_build_query(['token' => $token, 'email' => $user->email]);
                Mail::to($user->email)->send(new ResetPasswordMail($link, (string) Read::get('locale', $user->langcode)));
            }

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AuthClass->api_forgot');
        }
    }

    // Sets the new password from the e-mailed link and signs in.
    public function api_reset(): ResultClass
    {
        try {
            if (!General::PasswordControl(Read::raw('password'))) {
                return $this->fail('weak_password');
            }
            $user = Users::where('email', Read::email())->where('status', Users::STATUS_ACTIVE)->first();
            if (!$user || !Password::broker()->tokenExists($user, (string) Read::get('token', ''))) {
                return $this->fail('bad_link');
            }
            $user->password = Read::raw('password');
            $user->approve_date ??= now();
            $user->update_date = now();
            $user->save();
            Password::broker()->deleteToken($user);
            // A forgotten password may be a stolen one: every other device is signed out.
            $user->tokens()->get()->each(fn ($token) => Sessions::end($token));

            return $this->general_login($user);
        } catch (\Throwable $th) {
            return $this->error($th, 'AuthClass->api_reset');
        }
    }
}
