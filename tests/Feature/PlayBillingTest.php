<?php

namespace Tests\Feature;

use App\Code\Services\PlayBilling;
use App\Models\auth\Users;
use App\Models\Licenses;
use App\Models\StorePurchases;
use Tests\TestCase;

// A Play subscription on an account, as PlayBilling::apply keeps it (Google itself is not called).
class PlayBillingTest extends TestCase
{
    private function purchase(string $state, int $days): array
    {
        return PlayBilling::interpret([
            'subscriptionState' => $state, 'latestOrderId' => 'GPA.1',
            'lineItems' => [['productId' => 'pro', 'expiryTime' => gmdate('Y-m-d\TH:i:s\Z', time() + 86400 * $days)]],
        ]);
    }

    public function test_a_purchase_gives_pro_and_a_renewal_lengthens_it(): void
    {
        $user = Users::add('ayse@example.com', 'gizli-sifre', '', 'tr');
        $first = $this->purchase('SUBSCRIPTION_STATE_ACTIVE', 30);
        PlayBilling::apply($user, 'token-1', $first);
        $user->refresh();
        $this->assertTrue($user->isPro());
        $this->assertSame(1, Licenses::where('user_id', $user->id)->where('source', 'play')->where('status', 1)->count());

        // The same token again, a month on: the licence is the same, its end later.
        $later = $this->purchase('SUBSCRIPTION_STATE_ACTIVE', 60);
        PlayBilling::apply($user, 'token-1', $later);
        $this->assertSame(1, Licenses::where('user_id', $user->id)->where('source', 'play')->count());
        $this->assertSame($later['expires']->timestamp, $user->fresh()->pro_until->timestamp);
    }

    public function test_an_ended_subscription_takes_pro_back_but_not_another_licence(): void
    {
        $user = Users::add('ali@example.com', 'gizli-sifre', '', 'tr');
        $user->grant('admin', now()->addDays(90), null, 'gift');
        PlayBilling::apply($user, 'token-2', $this->purchase('SUBSCRIPTION_STATE_ACTIVE', 30));
        PlayBilling::apply($user, 'token-2', $this->purchase('SUBSCRIPTION_STATE_EXPIRED', 30));
        $this->assertSame(0, Licenses::where('user_id', $user->id)->where('source', 'play')->where('status', 1)->count());
        $this->assertTrue($user->fresh()->isPro(), 'the gift is still running');
    }

    public function test_a_token_cannot_be_taken_by_another_account(): void
    {
        $one = Users::add('bir@example.com', 'gizli-sifre', '', 'tr');
        $two = Users::add('iki@example.com', 'gizli-sifre', '', 'tr');
        PlayBilling::apply($one, 'token-3', $this->purchase('SUBSCRIPTION_STATE_ACTIVE', 30));
        $this->expectException(\DomainException::class);
        try {
            PlayBilling::apply($two, 'token-3', $this->purchase('SUBSCRIPTION_STATE_ACTIVE', 30));
        } finally {
            $this->assertFalse($two->fresh()->isPro());
            $this->assertSame(1, StorePurchases::where('token_hash', hash('sha256', 'token-3'))->count());
        }
    }
}
