<?php

namespace Tests\Feature;

use App\Mail\OrderAdminMail;
use App\Mail\OrderApprovedMail;
use App\Mail\SeatInviteMail;
use App\Models\auth\Users;
use App\Models\Orders;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class OrderTest extends TestCase
{
    private const BILLING = ['name' => 'Deneme Okulu', 'country' => 'TR', 'line1' => 'Deneme Sokak 1', 'postal' => '34000', 'district' => 'Merkez', 'city' => 'İstanbul'];

    private function teacher(string $email, bool $admin = false): Users
    {
        $user = Users::add($email, 'gizli-sifre', '', 'tr');
        $user->type_id = $admin ? Users::TYPE_ADMIN : Users::TYPE_TEACHER;
        $user->save();

        return $user;
    }

    private function as(Users $user, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();
        // Work left for after an answer would run again with every later request of one test.
        (fn () => $this->terminatingCallbacks = [])->call($this->app);
        $abilities = str_starts_with($path, 'admin/') ? [Users::PANEL] : ['*'];

        return $this->withToken($user->createToken('test', $abilities)->plainTextToken)->postJson("/api/$path", $body);
    }

    private function buy(Users $user, array $more = []): Orders
    {
        $id = $this->as($user, 'orders/create', $more + ['plan' => 'pro', 'period' => 'yearly', 'method' => 'transfer', 'billing' => self::BILLING])
            ->assertJsonPath('status', true)->json('data.order.id');

        return Orders::findOrFail($id);
    }

    public function test_a_transfer_waits_for_the_admin_and_then_gives_pro(): void
    {
        Mail::fake();
        $admin = $this->teacher('admin@example.com', true);
        $buyer = $this->teacher('alici@example.com');

        $this->postJson('/api/orders/quote', ['plan' => 'pro'])->assertJsonPath('status', false)->assertJsonMissingPath('data.quote');
        $order = $this->buy($buyer, ['period' => 'monthly']);
        $this->assertSame('pending', $order->status);
        $this->assertFalse($buyer->fresh()->isPro());
        Mail::assertSent(OrderAdminMail::class, fn ($mail) => $mail->hasTo('admin@example.com') && $mail->order->id === $order->id);

        $this->as($admin, 'admin/orders', ['method' => 'transfer', 'status' => 'pending'])
            ->assertJsonPath('data.orders.0.email', 'alici@example.com')
            ->assertJsonPath('data.orders.0.billing.district', 'Merkez')
            ->assertJsonPath('data.transfers', 1);
        $this->as($admin, 'admin/order_decide', ['id' => $order->id, 'action' => 'approve'])->assertJsonPath('status', true);
        $this->assertTrue($buyer->fresh()->isPro());
        $first = $buyer->fresh()->pro_until;
        Mail::assertSent(OrderApprovedMail::class, fn ($mail) => $mail->hasTo('alici@example.com'));
        $this->as($admin, 'admin/order_decide', ['id' => $order->id, 'action' => 'approve'])->assertJsonPath('message', 'not_allowed');

        // A renewal adds to what is left; cancelling it takes only its own time back.
        $second = $this->buy($buyer, ['period' => 'monthly']);
        $this->as($admin, 'admin/order_decide', ['id' => $second->id, 'action' => 'approve'])->assertJsonPath('status', true);
        $this->assertTrue($buyer->fresh()->pro_until->gt($first->copy()->addDays(27)));
        $this->as($admin, 'admin/order_decide', ['id' => $second->id, 'action' => 'cancel'])->assertJsonPath('status', true);
        $this->assertSame($first->timestamp, $buyer->fresh()->pro_until->timestamp);
        $this->as($admin, 'admin/order_decide', ['id' => $order->id, 'action' => 'cancel'])->assertJsonPath('status', true);
        $this->assertFalse($buyer->fresh()->isPro());
    }

    public function test_only_open_methods_and_full_billing_details_are_taken(): void
    {
        Mail::fake();
        $admin = $this->teacher('admin@example.com', true);
        $buyer = $this->teacher('alici@example.com');

        $this->as($buyer, 'orders/quote', ['plan' => 'pro'])->assertJsonPath('data.methods', ['apple_pay', 'google_pay', 'card', 'transfer']);
        $this->as($admin, 'admin/payments_save', ['methods' => ['transfer'], 'bank_iban' => 'TR00 0000'])->assertJsonPath('data.methods', ['transfer']);
        $this->as($buyer, 'orders/quote', ['plan' => 'pro'])->assertJsonPath('data.bank.bank_iban', 'TR00 0000')->assertJsonPath('data.methods', ['transfer']);
        $this->as($buyer, 'orders/create', ['plan' => 'pro', 'method' => 'card', 'billing' => self::BILLING])->assertJsonPath('message', 'bad_method');
        $this->as($buyer, 'orders/create', ['plan' => 'pro', 'method' => 'transfer', 'billing' => ['name' => 'X']])->assertJsonPath('message', 'bad_billing');
        $this->as($admin, 'admin/payments_save', ['methods' => []])->assertJsonPath('data.methods', []);
        $this->as($buyer, 'orders/create', ['plan' => 'pro', 'method' => 'transfer', 'billing' => self::BILLING])->assertJsonPath('message', 'bad_method');
        $this->as($buyer, 'orders/quote', ['plan' => 'corporate', 'seats' => 100000])->assertJsonPath('status', false);

        // Somebody else's order cannot be touched.
        $this->as($admin, 'admin/payments_save', ['methods' => ['transfer']]);
        $order = $this->buy($buyer);
        $other = $this->teacher('baska@example.com');
        $this->as($other, 'orders/withdraw', ['id' => $order->id])->assertJsonPath('message', 'not_found');
        $this->as($buyer, 'orders/withdraw', ['id' => $order->id])->assertJsonPath('data.orders.0.status', 'cancelled');
    }

    public function test_a_school_gives_its_places_to_addresses(): void
    {
        Mail::fake();
        $admin = $this->teacher('admin@example.com', true);
        $school = $this->teacher('okul@example.com');
        $known = $this->teacher('kayitli@example.com');
        // This one has Pro of their own; the school's list must not take it away.
        $own = $this->teacher('kendi@example.com');
        $own->setPlan('pro', now()->addYears(2), 'admin');

        $order = $this->buy($school, ['plan' => 'corporate', 'seats' => 3]);
        $this->as($school, 'orders/members', ['id' => $order->id, 'emails' => ['kayitli@example.com']])->assertJsonPath('message', 'not_found');
        $this->as($admin, 'admin/order_decide', ['id' => $order->id, 'action' => 'approve'])->assertJsonPath('status', true);
        // Buying for a school does not make the buyer Pro by itself.
        $this->assertFalse($school->fresh()->isPro());

        $this->as($school, 'orders/members', ['id' => $order->id, 'emails' => ['a@x.com', 'b@x.com', 'c@x.com', 'd@x.com']])->assertJsonPath('message', 'too_many_members');
        $this->as($school, 'orders/members', ['id' => $order->id, 'emails' => ['bozuk']])->assertJsonPath('message', 'bad_email');
        $this->as($school, 'orders/members', ['id' => $order->id, 'emails' => ['Kayitli@example.com', 'yeni@example.com', 'kendi@example.com']])
            ->assertJsonPath('data.orders.0.members.0.active', true)
            ->assertJsonPath('data.orders.0.members.1.active', false);
        $this->assertTrue($known->fresh()->isPro());
        Mail::assertSent(SeatInviteMail::class, 3);
        Mail::assertSent(SeatInviteMail::class, fn ($mail) => $mail->hasTo('yeni@example.com') && !$mail->registered);
        Mail::assertSent(SeatInviteMail::class, fn ($mail) => $mail->hasTo('kayitli@example.com') && $mail->registered);

        // Signing up with a listed address starts Pro at once.
        $this->app['auth']->forgetGuards();
        (fn () => $this->terminatingCallbacks = [])->call($this->app);
        $this->flushHeaders()->postJson('/api/auth/register', ['email' => 'yeni@example.com', 'password' => 'gizli-sifre', 'name' => 'Yeni', 'locale' => 'tr'])
            ->assertJsonPath('data.user.plan', 'pro');

        // Changing one address and taking one off: the old ones go back to free, no second mail
        // for the ones that stayed.
        $other = $this->teacher('degisen@example.com');
        $this->as($school, 'orders/members', ['id' => $order->id, 'emails' => ['degisen@example.com', 'yeni@example.com']])->assertJsonPath('status', true);
        $this->assertFalse($known->fresh()->isPro());
        $this->assertTrue($other->fresh()->isPro());
        $this->assertTrue($own->fresh()->isPro());
        $this->assertTrue($own->fresh()->pro_until->gt(now()->addMonths(18)));
        Mail::assertSent(SeatInviteMail::class, 4);

        $this->as($admin, 'admin/order_decide', ['id' => $order->id, 'action' => 'cancel'])->assertJsonPath('status', true);
        $this->assertFalse($other->fresh()->isPro());
        $this->assertFalse(Users::where('email', 'yeni@example.com')->first()->isPro());
    }

    public function test_the_mails_are_written(): void
    {
        Mail::fake();
        $buyer = $this->teacher('alici@example.com');
        $order = $this->buy($buyer, ['plan' => 'corporate', 'seats' => 5]);
        $invite = (new SeatInviteMail($order, 'yeni@example.com', false, 'tr'))->render();
        $this->assertStringContainsString('register?email=yeni%40example.com', $invite);
        $this->assertStringContainsString($order->number, (new OrderAdminMail($order, $buyer))->render());
        $this->assertStringContainsString('/profile', (new OrderApprovedMail($order))->render());
    }
}
