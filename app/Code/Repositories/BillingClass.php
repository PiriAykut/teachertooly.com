<?php

namespace App\Code\Repositories;

use App\Code\Services\Plan;
use App\Code\Services\PlayBilling;
use App\Code\Tools\ResultClass;
use Illuminate\Support\Facades\Validator;

// Buying Pro inside the Android app (Google Play).
class BillingClass extends Base
{
    // What the app needs before it opens Play's purchase sheet. Nothing is sold while the
    // packages are closed; purchases already made are still taken in (api_play).
    public function api_account(): ResultClass
    {
        try {
            if (!PlayBilling::configured() || Plan::closed()) {
                return $this->fail('billing_off');
            }

            return $this->ok(['account_id' => PlayBilling::accountId($this->user()), 'products' => PlayBilling::products()]);
        } catch (\Throwable $th) {
            return $this->error($th, 'BillingClass->api_account');
        }
    }

    // {token}: a purchase the app was just given or found again (restoring). Called as often as
    // the app likes: the same token only brings the account up to date.
    public function api_play(): ResultClass
    {
        try {
            if (!PlayBilling::configured()) {
                return $this->fail('billing_off');
            }
            if (Validator::make(request()->all(), ['token' => ['required', 'string', 'max:2000']])->fails()) {
                return $this->fail('bad_request');
            }
            $user = $this->user();
            $token = (string) request()->input('token');
            $purchase = PlayBilling::interpret(PlayBilling::fetch($token));
            if ($purchase['product'] === null || !in_array($purchase['product'], PlayBilling::products(), true)) {
                return $this->fail('invalid_purchase');
            }
            if ($purchase['account'] !== null && !hash_equals(PlayBilling::accountId($user), (string) $purchase['account'])) {
                return $this->fail('purchase_taken');
            }
            PlayBilling::apply($user, $token, $purchase);
            if ($purchase['entitled'] && !$purchase['acknowledged']) {
                PlayBilling::acknowledge($purchase['product'], $token);
            }

            return $this->ok(['user' => $user->fresh()->toApi()]);
        } catch (\DomainException $e) {
            return $this->fail($e->getMessage());
        } catch (\Throwable $th) {
            return $this->error($th, 'BillingClass->api_play');
        }
    }
}
