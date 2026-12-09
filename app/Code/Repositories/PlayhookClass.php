<?php

namespace App\Code\Repositories;

use App\Code\Services\PlayBilling;
use App\Code\Tools\ResultClass;
use App\Models\StorePurchases;

// Play's real-time notifications (Pub/Sub push to /api/playhook/notify?secret=...): renewals,
// endings, refunds. The notice only says which purchase changed; Google is asked what it is now.
class PlayhookClass extends Base
{
    public function api_notify(): ResultClass
    {
        try {
            $secret = (string) config('project.play_secret');
            if ($secret === '' || !hash_equals($secret, (string) request()->query('secret'))) {
                return $this->fail('forbidden');
            }
            $data = json_decode((string) base64_decode((string) request()->input('message.data'), true), true);
            $notice = is_array($data) && ($data['packageName'] ?? null) === config('project.play_package') ? ($data['subscriptionNotification'] ?? null) : null;
            // Tests and other kinds of notice need nothing: answering ok stops Play from sending them again.
            if (!is_array($notice) || empty($notice['purchaseToken'])) {
                return $this->ok();
            }
            $row = StorePurchases::where('token_hash', hash('sha256', (string) $notice['purchaseToken']))->first();
            // Not yet on any account: the app sends it itself when the purchase is done.
            if (!$row?->user) {
                return $this->ok();
            }
            PlayBilling::apply($row->user, $row->token, PlayBilling::interpret(PlayBilling::fetch($row->token)));

            return $this->ok();
        } catch (\Throwable $th) {
            // Not ok, so Play sends the notice again later.
            return $this->error($th, 'PlayhookClass->api_notify');
        }
    }
}
