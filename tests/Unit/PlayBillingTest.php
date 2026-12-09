<?php

namespace Tests\Unit;

use App\Code\Services\PlayBilling;
use PHPUnit\Framework\TestCase;

// Plain tests: nothing here touches the database or the network.
class PlayBillingTest extends TestCase
{
    private function answer(string $state, string $expiry, array $extra = []): array
    {
        return [
            'subscriptionState' => $state, 'latestOrderId' => 'GPA.1', 'acknowledgementState' => 'ACKNOWLEDGEMENT_STATE_PENDING',
            'lineItems' => [['productId' => 'pro', 'expiryTime' => $expiry]],
            'externalAccountIdentifiers' => ['obfuscatedExternalAccountId' => 'abc'],
        ] + $extra;
    }

    public function test_an_active_subscription_gives_pro_until_its_end(): void
    {
        $end = gmdate('Y-m-d\TH:i:s\Z', time() + 86400 * 20);
        $p = PlayBilling::interpret($this->answer('SUBSCRIPTION_STATE_ACTIVE', $end));
        $this->assertTrue($p['entitled']);
        $this->assertSame('pro', $p['product']);
        $this->assertSame('abc', $p['account']);
        $this->assertFalse($p['acknowledged']);
        $this->assertSame($end, $p['expires']->format('Y-m-d\TH:i:s\Z'));
    }

    public function test_a_cancelled_subscription_runs_to_its_end_and_a_grace_period_counts(): void
    {
        $end = gmdate('Y-m-d\TH:i:s\Z', time() + 86400);
        $this->assertTrue(PlayBilling::interpret($this->answer('SUBSCRIPTION_STATE_CANCELED', $end))['entitled']);
        $this->assertTrue(PlayBilling::interpret($this->answer('SUBSCRIPTION_STATE_IN_GRACE_PERIOD', $end))['entitled']);
    }

    public function test_hold_pause_expiry_and_pending_give_nothing(): void
    {
        $end = gmdate('Y-m-d\TH:i:s\Z', time() + 86400);
        foreach (['SUBSCRIPTION_STATE_ON_HOLD', 'SUBSCRIPTION_STATE_PAUSED', 'SUBSCRIPTION_STATE_EXPIRED', 'SUBSCRIPTION_STATE_PENDING', ''] as $state) {
            $this->assertFalse(PlayBilling::interpret($this->answer($state, $end))['entitled'], $state);
        }
    }

    public function test_an_end_in_the_past_gives_nothing_even_when_active(): void
    {
        $this->assertFalse(PlayBilling::interpret($this->answer('SUBSCRIPTION_STATE_ACTIVE', gmdate('Y-m-d\TH:i:s\Z', time() - 60)))['entitled']);
    }

    public function test_the_latest_end_among_several_lines_counts(): void
    {
        $late = gmdate('Y-m-d\TH:i:s\Z', time() + 86400 * 60);
        $p = PlayBilling::interpret(['subscriptionState' => 'SUBSCRIPTION_STATE_ACTIVE', 'lineItems' => [
            ['productId' => 'old', 'expiryTime' => gmdate('Y-m-d\TH:i:s\Z', time() + 86400)], ['productId' => 'pro', 'expiryTime' => $late],
        ]]);
        $this->assertSame('pro', $p['product']);
        $this->assertSame($late, $p['expires']->format('Y-m-d\TH:i:s\Z'));
    }

    public function test_an_empty_answer_is_not_a_purchase(): void
    {
        $p = PlayBilling::interpret([]);
        $this->assertFalse($p['entitled']);
        $this->assertNull($p['product']);
        $this->assertNull($p['expires']);
    }
}
