<?php

namespace Tests\Feature;

use App\Code\Tools\Settings;
use App\Models\auth\Users;
use App\Models\Licenses;
use Tests\TestCase;

// The paid plan, switched on in the panel (App\Code\Services\Plan).
class ProTest extends TestCase
{
    private function device(string $name): array
    {
        return ['device_id' => str_pad($name, 20, '0'), 'secret' => str_pad($name, 32, 's')];
    }

    private function teacher(string $email = 'ayse@example.com', bool $admin = false): Users
    {
        $user = Users::add($email, 'gizli-sifre', '', 'tr');
        if ($admin) {
            $user->forceFill(['type_id' => Users::TYPE_ADMIN])->save();
        }

        return $user;
    }

    private function with(?string $token, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return ($token ? $this->withToken($token) : $this)->postJson("/api/$path", $body);
    }

    private function token(Users $user): string
    {
        return $user->createToken('Win32')->plainTextToken;
    }

    private function panel(Users $admin, string $path, array $body = [])
    {
        return $this->with($admin->createToken('admin-panel', [Users::PANEL])->plainTextToken, "admin/$path", $body);
    }

    private function switchOn(): void
    {
        Settings::set('pro_active', '1');
    }

    public function test_switched_off_a_free_account_has_everything(): void
    {
        $user = $this->teacher();
        $this->with($this->token($user), 'profile/info')->assertJsonPath('data.user.full', true)->assertJsonPath('data.user.limits.class_lists', null);
        $this->with($this->token($user), 'sync/save', ['key' => 'settings', 'data' => '{}'])->assertJsonPath('status', true);
    }

    public function test_switched_on_a_free_account_saves_nothing_and_cannot_pair(): void
    {
        $this->switchOn();
        $token = $this->token($this->teacher());
        $this->with($token, 'profile/info')->assertJsonPath('data.user.full', false);
        foreach (['classes/save', 'sync/save', 'attendance/save', 'aquarium/save', 'badges/save', 'lessonplans/save', 'lessonplans/upload'] as $path) {
            $this->with($token, $path)->assertJsonPath('message', 'pro_required');
        }
        $code = $this->with(null, 'pair/create', $this->device('board'))->json('data.room.code');
        $this->with($token, 'pair/join', ['code' => $code] + $this->device('phone'))->assertJsonPath('message', 'pro_required');
        // Nor do the account's devices pair by themselves.
        $this->with($token, 'pair/info', $this->device('laptop'))->assertJsonPath('data.room', null);
    }

    public function test_a_free_account_is_signed_in_on_the_last_device_only(): void
    {
        $user = $this->teacher();
        $first = $this->token($user);
        $this->switchOn();
        $second = $this->token($user);
        $this->with($first, 'profile/info')->assertJsonPath('relogin', true);
        $this->with($second, 'profile/info')->assertJsonPath('status', true);
        // The panel's sign-in is not one of them.
        $user->createToken('admin-panel', [Users::PANEL]);
        $this->with($second, 'profile/info')->assertJsonPath('status', true);

        $third = $this->with(null, 'auth/login', ['email' => 'ayse@example.com', 'password' => 'gizli-sifre'])->json('data.token');
        $this->with($second, 'profile/info')->assertJsonPath('relogin', true);
        $this->with($third, 'profile/info')->assertJsonPath('status', true);
    }

    public function test_a_new_member_tries_pro_for_fifteen_days(): void
    {
        $this->switchOn();
        $this->with(null, 'auth/register', ['email' => 'yeni@example.com', 'password' => 'gizli-sifre'])
            ->assertJsonPath('data.user.plan', 'pro')->assertJsonPath('data.user.full', true);
        $license = Licenses::firstOrFail();
        $this->assertSame('trial', $license->source);
        $this->assertSame(now()->addDays(15)->toDateString(), $license->end_date->toDateString());
    }

    public function test_an_admin_gives_pro_with_a_note(): void
    {
        $this->switchOn();
        $admin = $this->teacher('admin@example.com', true);
        $user = $this->teacher();
        $body = ['id' => $user->id, 'plan' => 'pro', 'pro_until' => now()->addMonth()->toDateString()];
        $this->panel($admin, 'user_plan', $body)->assertJsonPath('message', 'note_required');
        $this->panel($admin, 'user_plan', $body + ['note' => 'Zümre hediyesi'])->assertJsonPath('data.user.plan', 'pro');
        $this->panel($admin, 'licenses')->assertJsonPath('data.licenses.0.note', 'Zümre hediyesi')
            ->assertJsonPath('data.licenses.0.by_admin', true)->assertJsonPath('data.licenses.0.given_by', 'admin@example.com');
    }

    public function test_an_admin_gives_a_school_package(): void
    {
        $this->switchOn();
        $admin = $this->teacher('admin@example.com', true);
        $owner = $this->teacher('okul@example.com');
        $body = ['id' => $owner->id, 'seats' => 3, 'pro_until' => now()->addYear()->toDateString()];
        $this->panel($admin, 'corporate_grant', $body)->assertJsonPath('message', 'note_required');
        $this->panel($admin, 'corporate_grant', $body + ['note' => 'Okul anlaşması'])->assertJsonPath('data.user.plan', 'pro');
        $this->panel($admin, 'licenses')->assertJsonPath('data.packages.0.seats', 3)->assertJsonPath('data.packages.0.used', 1)
            ->assertJsonPath('data.packages.0.note', 'Okul anlaşması')->assertJsonPath('data.packages.0.given_by', 'admin@example.com')
            ->assertJsonPath('data.licenses.0.source', 'corp-admin')->assertJsonPath('data.licenses.0.by_admin', true);

        // The owner lists the others, as with a bought package; their licences carry the note.
        $member = $this->teacher('uye@example.com');
        $order = $this->with($this->token($owner), 'orders/mine')->json('data.orders.0.id');
        $this->with($this->token($owner), 'orders/members', ['id' => $order, 'emails' => ['okul@example.com', 'uye@example.com']])->assertJsonPath('status', true);
        $this->assertTrue($member->fresh()->isPro());
        $this->assertSame('Okul anlaşması', $member->licenses()->first()->note);
    }

    public function test_the_switch(): void
    {
        $admin = $this->teacher('admin@example.com', true);
        $this->panel($admin, 'pro_settings')->assertJsonPath('data.active', false);
        $this->panel($admin, 'pro_settings_save', ['active' => true])->assertJsonPath('data.active', true);
        $this->get('/')->assertOk()->assertSee('15');
        $this->panel($admin, 'pro_settings_save', ['active' => false])->assertJsonPath('data.active', false);
    }

    public function test_closed_packages_are_free_for_everyone_and_not_sold(): void
    {
        $this->switchOn();
        $admin = $this->teacher('admin@example.com', true);
        $token = $this->token($this->teacher());
        $this->get('/')->assertOk()->assertSee('data-corp-range', false);
        $this->panel($admin, 'plans_close', ['closed' => true, 'until' => now()->subDays(2)->toDateString()])->assertJsonPath('message', 'bad_request');

        // Without a day: until the admin opens them.
        $this->panel($admin, 'plans_close', ['closed' => true])->assertJsonPath('data.closing.until', null);
        $this->with($token, 'profile/info')->assertJsonPath('data.user.full', true);
        $this->with(null, 'plans/info')->assertJsonPath('data.closed', ['until' => null]);
        $this->with($token, 'orders/quote', ['plan' => 'pro'])->assertJsonPath('message', 'plans_closed');
        $this->with($token, 'orders/create', ['plan' => 'pro'])->assertJsonPath('message', 'plans_closed');
        $this->panel($admin, 'pro_settings')->assertJsonPath('data.active', true)->assertJsonPath('data.closed', true);
        $this->get('/')->assertOk()->assertSee('Everything Is Free')->assertDontSee('data-corp-range', false)->assertDontSee('/checkout', false);
        $this->get('/board')->assertOk()->assertSee('<meta name="ftt-plans-closed" content="">', false);
        $this->get('/api-docs')->assertOk()->assertDontSee('Get the school package');

        $this->panel($admin, 'plans_close', ['closed' => false])->assertJsonPath('data.closing', null);
        $this->with($token, 'profile/info')->assertJsonPath('data.user.full', false);
        $this->get('/board')->assertOk()->assertDontSee('ftt-plans-closed', false);
    }

    public function test_packages_closed_until_a_day_open_by_themselves(): void
    {
        $this->switchOn();
        $admin = $this->teacher('admin@example.com', true);
        $token = $this->token($this->teacher());
        $until = now()->addDays(10)->toDateString();

        // The day is told to visitors only when the admin wants it.
        $this->panel($admin, 'plans_close', ['closed' => true, 'until' => $until, 'show_date' => false])->assertJsonPath('data.closing.until', $until);
        $this->with(null, 'plans/info')->assertJsonPath('data.closed', ['until' => null]);
        $this->get('/board')->assertDontSee($until);
        $this->panel($admin, 'plans_close', ['closed' => true, 'until' => $until, 'show_date' => true])->assertJsonPath('status', true);
        $this->with(null, 'plans/info')->assertJsonPath('data.closed', ['until' => $until]);
        $this->get('/board')->assertSee('<meta name="ftt-plans-closed" content="' . $until . '">', false);
        $this->get('/')->assertSee('class="price-off"', false);

        $this->travelTo(now()->addDays(10)->setTime(23, 0));
        $this->with(null, 'plans/info')->assertJsonPath('data.closed', ['until' => $until]);
        $this->travelTo(now()->addHours(2));
        $this->with(null, 'plans/info')->assertJsonPath('data.closed', null);
        $this->with($token, 'profile/info')->assertJsonPath('data.user.full', false);
    }
}
