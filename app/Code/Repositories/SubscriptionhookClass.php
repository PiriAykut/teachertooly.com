<?php

namespace App\Code\Repositories;

use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\auth\Users;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;

// Turning Pro on and off, protected by a shared secret, until a payment provider is chosen.
class SubscriptionhookClass extends Base
{
    // {email, plan: pro|free, pro_until?} with the X-FTT-Secret header.
    public function api_plan(): ResultClass
    {
        try {
            $secret = config('project.billing_secret');
            if (!$secret || !hash_equals($secret, (string) request()->header('X-FTT-Secret'))) {
                return $this->fail('forbidden');
            }
            $validator = Validator::make(request()->all(), [
                'email' => ['required', 'email'],
                'plan' => ['required', 'in:free,pro'],
                'pro_until' => ['nullable', 'date'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            if (!$user = Users::where('email', Read::email())->first()) {
                return $this->fail('not_found');
            }
            $until = Read::get('pro_until');
            $user->setPlan(Read::get('plan'), $until ? Carbon::parse($until)->utc() : null, 'hook');

            return $this->ok(['user' => $user->toApi()]);
        } catch (\Throwable $th) {
            return $this->error($th, 'SubscriptionhookClass->api_plan');
        }
    }
}
