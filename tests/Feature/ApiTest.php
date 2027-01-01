<?php

namespace Tests\Feature;

use App\Code\Services\PairSocket;
use App\Mail\NewUserAdminMail;
use App\Mail\ResetPasswordMail;
use App\Code\Tools\Settings;
use App\Models\auth\Users;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ApiTest extends TestCase
{
    private function teacher(string $email = 'ayse@example.com', string $plan = 'free', bool $admin = false): Users
    {
        $user = Users::add($email, 'gizli-sifre', '', 'tr');
        $user->plan = $plan;
        $user->type_id = $admin ? Users::TYPE_ADMIN : Users::TYPE_TEACHER;
        $user->save();

        return $user;
    }

    // A POST as that teacher, with a real token.
    private function as(Users $user, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();

        // The admin panel has tokens of its own.
        $abilities = str_starts_with($path, 'admin/') ? [Users::PANEL] : ['*'];

        return $this->withToken($user->createToken('test', $abilities)->plainTextToken)->postJson("/api/$path", $body);
    }

    public function test_health(): void
    {
        $this->getJson('/api/health')->assertOk()->assertJsonPath('status', true);
    }

    public function test_register_and_login(): void
    {
        Settings::set('pro_active', '1');
        $this->postJson('/api/auth/register', ['email' => 'Ayse@Example.com', 'password' => 'gizli-sifre', 'type_id' => 2])
            ->assertJsonPath('status', true)->assertJsonPath('data.user.email', 'ayse@example.com')
            ->assertJsonPath('data.user.is_admin', false)->assertJsonPath('data.user.plan', 'pro');
        $this->postJson('/api/auth/register', ['email' => 'ayse@example.com', 'password' => 'gizli-sifre'])->assertJsonPath('message', 'email_taken');
        $this->postJson('/api/auth/register', ['email' => 'b@example.com', 'password' => 'kisa'])->assertJsonPath('message', 'weak_password');
        $this->postJson('/api/auth/register', ['email' => 'b@example.com', 'password' => str_repeat('a', 201)])->assertJsonPath('message', 'weak_password');
        $this->postJson('/api/auth/register', ['email' => 'bozuk', 'password' => 'gizli-sifre'])->assertJsonPath('message', 'bad_email');
        $this->postJson('/api/auth/login', ['email' => 'ayse@example.com', 'password' => 'yanlis-sifre'])->assertJsonPath('message', 'wrong_login');
        $token = $this->postJson('/api/auth/login', ['email' => 'AYSE@example.com', 'password' => 'gizli-sifre'])->json('data.token');
        $this->withToken($token)->postJson('/api/profile/info')->assertJsonPath('data.user.email', 'ayse@example.com');
    }

    public function test_without_a_token_the_answer_asks_to_sign_in_again(): void
    {
        foreach (['profile/info', 'sync/list', 'classes/list', 'admin/users'] as $path) {
            $this->postJson("/api/$path")->assertOk()->assertJsonPath('message', 'login_required')->assertJsonPath('relogin', true);
        }
    }

    public function test_a_passive_account_is_shut_out_and_unknown_actions_are_refused(): void
    {
        $user = $this->teacher();
        $this->as($user, 'profile/nothing')->assertJsonPath('message', 'invalid_action');
        $user->status = Users::STATUS_PASSIVE;
        $user->save();
        $this->as($user, 'profile/info')->assertJsonPath('message', 'login_required');
    }

    public function test_reset_link(): void
    {
        Mail::fake();
        $this->teacher();
        $this->postJson('/api/auth/forgot', ['email' => 'kimse@example.com'])->assertJsonPath('status', true);
        Mail::assertNothingSent();
        $this->postJson('/api/auth/forgot', ['email' => 'ayse@example.com'])->assertJsonPath('status', true);
        $link = null;
        Mail::assertSent(ResetPasswordMail::class, function (ResetPasswordMail $mail) use (&$link) {
            $link = $mail->link;

            return $mail->language === 'tr';
        });
        parse_str(parse_url($link, PHP_URL_QUERY), $query);
        $this->postJson('/api/auth/reset', ['email' => $query['email'], 'token' => 'yanlis', 'password' => 'yeni-sifre-1'])->assertJsonPath('message', 'bad_link');
        $this->postJson('/api/auth/reset', $query + ['password' => 'yeni-sifre-1'])->assertJsonPath('status', true);
        $this->postJson('/api/auth/reset', $query + ['password' => 'baska-sifre'])->assertJsonPath('message', 'bad_link');
    }

    public function test_profile_password_logout_and_delete(): void
    {
        $user = $this->teacher();
        $this->as($user, 'profile/save', ['name' => ' Ayşe '])->assertJsonPath('data.user.name', 'Ayşe')->assertJsonPath('data.user.locale', 'tr');
        $this->as($user, 'profile/password', ['current_password' => 'yanlis', 'password' => 'yeni-sifre-1'])->assertJsonPath('message', 'wrong_password');
        $this->as($user, 'profile/password', ['current_password' => 'gizli-sifre', 'password' => 'yeni-sifre-1'])->assertJsonPath('status', true);
        $this->assertSame(1, $user->tokens()->count());
        $user->tokens()->delete();
        $this->as($user, 'authprivate/logout')->assertJsonPath('status', true);
        $this->assertSame(0, $user->tokens()->count());
        $this->as($user, 'profile/delete')->assertJsonPath('status', true);
        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_classes_are_rows_with_encrypted_names_(): void
    {
        Settings::set('pro_active', '0');
        $user = $this->teacher();
        $one = ['id' => 'a1', 'name' => '5-A', 'names' => "Ali\n\n  Select Show \nCan"];
        $this->as($user, 'classes/save', ['classes' => [$one], 'active' => 'a1'])
            ->assertJsonPath('data.version', 1)->assertJsonPath('data.active', 'a1')
            ->assertJsonPath('data.classes.0.names', "Ali\nSelect Show\nCan");
        $this->assertDatabaseCount('students', 3);
        $this->assertDatabaseMissing('students', ['name' => 'Ali']);
        $this->as($user, 'classes/save', ['classes' => [], 'active' => null])->assertJsonPath('data.version', 2);
        $this->assertDatabaseCount('students', 0);
        $this->as($user, 'classes/list')->assertJsonCount(0, 'data.classes');
    }

    public function test_sync(): void
    {
        Settings::set('pro_active', '1');
        $free = $this->teacher('free@example.com');
        $this->as($free, 'sync/save', ['key' => 'board', 'data' => '{}'])->assertJsonPath('message', 'pro_required');
        $this->as($free, 'sync/save', ['key' => 'settings', 'data' => '{}'])->assertJsonPath('message', 'pro_required');
        $free->erase();

        $pro = $this->teacher('pro@example.com', 'pro');
        $this->as($pro, 'sync/get', ['key' => 'settings'])->assertJsonPath('message', 'not_found');
        $this->as($pro, 'sync/save', ['key' => 'settings', 'data' => 'one'])->assertJsonPath('data.document.version', 1);
        $this->as($pro, 'sync/save', ['key' => 'settings', 'data' => 'two', 'base_version' => 1])->assertJsonPath('data.document.version', 2);
        $this->as($pro, 'sync/save', ['key' => 'settings', 'data' => 'old', 'base_version' => 1])
            ->assertJsonPath('message', 'conflict')->assertJsonPath('data.document.data', 'two');
        $this->as($pro, 'sync/save', ['key' => 'Bad Key', 'data' => 'x'])->assertJsonPath('message', 'bad_key');
        config(['plans.pro.max_document_bytes' => 3]);
        $this->as($pro, 'sync/save', ['key' => 'games', 'data' => 'xxxx'])->assertJsonPath('message', 'too_large');
        $this->as($pro, 'sync/list')->assertJsonCount(1, 'data.documents');
        $this->as($pro, 'sync/delete', ['key' => 'settings'])->assertJsonPath('status', true);
        $this->assertDatabaseCount('documents', 0);
    }

    public function test_the_panel_counts_sessions_and_last_seen_the_same_everywhere(): void
    {
        $admin = $this->teacher('admin@example.com', 'free', true);
        $login = fn (string $path, string $email) => $this->postJson("/api/$path", ['email' => $email, 'password' => 'gizli-sifre']);
        $login('adminauth/login', 'admin@example.com');
        $teacher = $this->teacher();
        $token = $login('auth/login', 'ayse@example.com')->json('data.token');
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->postJson('/api/authprivate/logout')->assertJsonPath('status', true);

        // Signed out: no session left, but still seen.
        $row = $this->as($admin, 'admin/user_detail', ['id' => $teacher->id])->assertJsonPath('data.user.devices', 0);
        $this->assertNotNull($row->json('data.user.last_seen'));
        // The panel's own sign-in is not one of the admin's app sessions (the test's token is).
        $this->assertSame($admin->tokens()->where('name', 'test')->count() + 1, $this->as($admin, 'admin/user_detail', ['id' => $admin->id])->json('data.user.devices'));
    }

    public function test_the_admins_are_told_of_a_new_account(): void
    {
        Mail::fake();
        $admin = $this->teacher('admin@example.com', 'free', true);

        $this->postJson('/api/auth/register', ['email' => 'yeni@example.com', 'password' => 'gizli-sifre', 'name' => 'Yeni', 'locale' => 'tr'])->assertJsonPath('status', true);
        Mail::assertSent(NewUserAdminMail::class, fn ($mail) => $mail->hasTo('admin@example.com') && $mail->user->email === 'yeni@example.com' && $mail->how === 'form');
        $html = (new NewUserAdminMail(Users::where('email', 'yeni@example.com')->first(), 'form', $admin))->render();
        $this->assertStringContainsString('yeni@example.com', $html);

        $this->as($admin, 'admin/user_add', ['email' => 'panel@example.com', 'password' => 'gizli-sifre'])->assertJsonPath('status', true);
        Mail::assertSent(NewUserAdminMail::class, fn ($mail) => $mail->user->email === 'panel@example.com' && $mail->how === 'admin');
    }

    public function test_the_admin_panel_has_a_sign_in_of_its_own(): void
    {
        $this->teacher('admin@example.com', 'free', true);
        $this->teacher();
        $login = fn (string $path, string $email) => $this->postJson("/api/$path", ['email' => $email, 'password' => 'gizli-sifre']);
        $with = function (string $token, string $path) {
            $this->app['auth']->forgetGuards();

            return $this->withToken($token)->postJson("/api/$path");
        };

        $login('adminauth/login', 'ayse@example.com')->assertJsonPath('message', 'wrong_login');
        $panel = $login('adminauth/login', 'admin@example.com')->assertJsonPath('status', true)->json('data.token');
        $app = $login('auth/login', 'admin@example.com')->json('data.token');

        $with($panel, 'admin/me')->assertJsonPath('data.user.email', 'admin@example.com');
        $with($panel, 'profile/info')->assertJsonPath('message', 'login_required');
        $with($app, 'admin/users')->assertJsonPath('message', 'forbidden');
        $with($app, 'profile/info')->assertJsonPath('status', true);

        $change = function (string $current, string $next) use ($panel) {
            $this->app['auth']->forgetGuards();

            return $this->withToken($panel)->postJson('/api/admin/password', ['current_password' => $current, 'password' => $next]);
        };
        $change('yanlis-sifre', 'yeni-sifre-1')->assertJsonPath('message', 'wrong_password');
        $change('gizli-sifre', 'kisa')->assertJsonPath('message', 'weak_password');
        $change('gizli-sifre', 'yeni-sifre-1')->assertJsonPath('status', true);
        // This session stays; the app's is signed out, and only the new password opens the panel.
        $with($panel, 'admin/me')->assertJsonPath('status', true);
        $with($app, 'profile/info')->assertJsonPath('message', 'login_required');
        $login('adminauth/login', 'admin@example.com')->assertJsonPath('message', 'wrong_login');

        $with($panel, 'admin/logout')->assertJsonPath('status', true);
        $with($panel, 'admin/me')->assertJsonPath('message', 'login_required');
        $this->get('/admin')->assertOk()->assertHeader('X-Robots-Tag', 'noindex, nofollow');
    }

    public function test_admin(): void
    {
        $teacher = $this->teacher();
        $this->as($teacher, 'admin/users')->assertJsonPath('message', 'forbidden');
        $this->as($teacher, 'profile/pro_request')->assertJsonPath('data.user.pro_requested', true);

        $admin = $this->teacher('admin@example.com', 'free', true);
        $this->as($admin, 'admin/users', ['plan' => 'requested'])->assertJsonCount(1, 'data.users')->assertJsonPath('data.stats.total', 2);
        $this->as($admin, 'admin/users', ['search' => 'ays', 'sort' => 'seen'])->assertJsonCount(1, 'data.users');
        $this->as($admin, 'admin/user_plan', ['id' => $teacher->id, 'plan' => 'pro', 'note' => 'test', 'pro_until' => '2030-06-30'])->assertJsonPath('data.user.plan', 'pro');
        $this->assertSame('2030-06-30', $teacher->fresh()->pro_until->toDateString());
        $this->as($admin, 'admin/users', ['plan' => 'requested'])->assertJsonCount(0, 'data.users');
        $this->as($admin, 'admin/user_password', ['id' => $teacher->id, 'password' => 'yeni-sifre-1'])->assertJsonPath('data.user.devices', 0);
        $this->as($admin, 'admin/user_signout', ['id' => $teacher->id])->assertJsonPath('status', true);
        $this->as($admin, 'admin/user_add', ['email' => 'yeni@example.com', 'password' => 'gizli-sifre', 'plan' => 'pro', 'note' => 'test'])->assertJsonPath('data.user.plan', 'pro');
        $this->as($admin, 'admin/user_delete', ['id' => $admin->id])->assertJsonPath('message', 'is_admin');
        $this->as($admin, 'admin/user_delete', ['id' => $teacher->id])->assertJsonPath('status', true);
        $this->assertNull(DB::table('users')->where('id', $teacher->id)->first());
    }

    public function test_plan_webhook_needs_its_secret(): void
    {
        $this->teacher();
        config(['project.billing_secret' => 'top-secret']);
        $body = ['email' => 'ayse@example.com', 'plan' => 'pro', 'pro_until' => '2099-01-01'];
        $this->postJson('/api/subscriptionhook/plan', $body)->assertJsonPath('message', 'forbidden');
        $this->postJson('/api/subscriptionhook/plan', $body, ['X-FTT-Secret' => 'top-secret'])->assertJsonPath('data.user.plan', 'pro');
    }

    public function test_usage_is_logged_for_guests_and_members_and_analysed(): void
    {
        // What the browser tests (tests/js) left on the test_ tables; undone with the test.
        DB::table('usage_logs')->delete();
        DB::table('tools')->delete();
        $event = ['uid' => 'e1', 'tool' => 'new-tool', 'event' => 'open', 'at' => now()->toIso8601String()];
        $body = ['visitor_id' => 'v1', 'session_id' => 's1', 'timezone' => 'Europe/Istanbul', 'events' => [$event]];
        $this->postJson('/api/track/events', $body)->assertJsonPath('status', true);
        $this->postJson('/api/track/events', $body)->assertJsonPath('status', true); // resent: kept once
        $this->assertDatabaseCount('usage_logs', 1);
        $this->assertDatabaseHas('usage_logs', ['country_code' => 'TR', 'user_id' => null, 'geo_source' => 'timezone']);
        $this->assertDatabaseHas('tools', ['code' => 'new-tool', 'auto_created' => true]);
        $this->postJson('/api/track/events', ['events' => [['tool' => 'Bad Code']]] + $body)->assertJsonPath('message', 'bad_request');

        $teacher = $this->teacher();
        $this->as($teacher, 'track/events', ['visitor_id' => 'v2', 'events' => [['uid' => 'e2'] + $event, ['uid' => 'e3', 'event' => 'close', 'duration' => 30] + $event]] + $body);
        $this->assertSame('TR', $teacher->fresh()->country_code);

        $admin = $this->teacher('admin@example.com', 'free', true);
        $this->as($admin, 'admin/dashboard')->assertJsonPath('data.totals.uses', 2)->assertJsonPath('data.totals.guests', 1)
            ->assertJsonPath('data.totals.members', 1)->assertJsonPath('data.totals.avg_duration', 30)->assertJsonPath('data.countries.0.country_code', 'TR');
        $this->as($admin, 'admin/dashboard', ['audience' => 'guest'])->assertJsonPath('data.totals.uses', 1);
        $this->as($admin, 'admin/logs', ['search' => 'ayse'])->assertJsonPath('data.found', 2);
        $this->as($admin, 'admin/tool_save', ['code' => 'timer', 'name' => 'Timer'])->assertJsonPath('status', true);
        $this->as($admin, 'admin/tool_save', ['code' => 'timer', 'name' => 'Again'])->assertJsonPath('message', 'code_taken');
        $this->as($admin, 'admin/tools')->assertJsonCount(2, 'data.tools')->assertJsonPath('data.tools.0.uses', 2);
        $this->as($teacher, 'admin/logs')->assertJsonPath('message', 'forbidden');

        $teacher->erase();
        $this->assertDatabaseCount('usage_logs', 1);
        $this->artisan('ftt:prune-logs --days=1')->assertSuccessful();
    }

    public function test_admin_roles_and_licences(): void
    {
        $admin = $this->teacher('admin@example.com', 'free', true);
        $this->as($admin, 'admin/user_add', ['email' => 'second@example.com', 'password' => 'gizli-sifre', 'is_admin' => true, 'plan' => 'pro', 'note' => 'test'])
            ->assertJsonPath('data.user.is_admin', true);
        $second = Users::where('email', 'second@example.com')->first();
        $this->as($admin, 'admin/user_role', ['id' => $second->id, 'is_admin' => false])->assertJsonPath('data.user.is_admin', false);
        $this->as($admin, 'admin/user_role', ['id' => $admin->id, 'is_admin' => false])->assertJsonPath('message', 'own_account');
        $this->as($second->fresh(), 'admin/licenses')->assertJsonPath('message', 'forbidden');

        $this->as($admin, 'admin/user_plan', ['id' => $second->id, 'plan' => 'pro', 'note' => 'test', 'pro_until' => now()->addDays(10)->toDateString()]);
        $list = $this->as($admin, 'admin/licenses', ['search' => 'second']);
        $list->assertJsonPath('data.found', 2)->assertJsonPath('data.stats.expiring', 1)->assertJsonPath('data.stats.cancelled', 1)
            ->assertJsonPath('data.licenses.0.given_by', 'admin@example.com');
        $this->as($admin, 'admin/license_cancel', ['id' => $list->json('data.licenses.0.id')])->assertJsonPath('status', true);
        $this->assertFalse($second->fresh()->isPro());
    }

    public function test_a_teacher_changes_their_own_email(): void
    {
        $teacher = $this->teacher();
        $this->teacher('other@example.com');
        $this->as($teacher, 'profile/email', ['email' => 'new@example.com', 'current_password' => 'yanlis-sifre'])->assertJsonPath('message', 'wrong_password');
        $this->as($teacher, 'profile/email', ['email' => 'other@example.com', 'current_password' => 'gizli-sifre'])->assertJsonPath('message', 'email_taken');
        $this->as($teacher, 'profile/email', ['email' => 'New@Example.com', 'current_password' => 'gizli-sifre'])->assertJsonPath('data.user.email', 'new@example.com');
    }

    // Joining a code needs an account; the other calls of these tests stay signed out.
    private function join(array $body)
    {
        $answer = $this->as(Users::where('email', 'joiner@example.com')->first() ?? $this->teacher('joiner@example.com'), 'pair/join', $body);
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $answer;
    }

    public function test_behind_cloudflare_the_visitors_own_address_is_kept(): void
    {
        $device = ['device_id' => str_repeat('a', 32), 'secret' => str_repeat('b', 64)];
        $this->withServerVariables(['REMOTE_ADDR' => '172.70.47.194'])->withHeader('X-Forwarded-For', '203.0.113.7')
            ->postJson('/api/pair/create', $device)->assertJsonPath('status', true);
        $this->assertDatabaseHas('pair_devices', ['ip' => '203.0.113.7']);

        // Anyone else cannot claim another address.
        $other = ['device_id' => str_repeat('c', 32), 'secret' => str_repeat('d', 64)];
        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.9'])->withHeader('X-Forwarded-For', '203.0.113.8')
            ->postJson('/api/pair/create', $other)->assertJsonPath('status', true);
        $this->assertDatabaseHas('pair_devices', ['ip' => '198.51.100.9']);
    }

    public function test_joining_a_code_needs_an_account(): void
    {
        $owner = ['device_id' => str_repeat('a', 32), 'secret' => str_repeat('b', 64)];
        $guest = ['device_id' => str_repeat('c', 32), 'secret' => str_repeat('d', 64)];
        $code = $this->postJson('/api/pair/create', $owner)->assertJsonPath('status', true)->json('data.room.code');
        $this->postJson('/api/pair/join', $guest + ['code' => $code])->assertJsonPath('message', 'login_required');
        $this->join($guest + ['code' => $code])->assertJsonCount(2, 'data.room.devices');
    }

    public function test_a_signed_in_device_manages_others(): void
    {
        $body = fn (string $name) => ['device_id' => str_pad($name, 20, '0'), 'secret' => str_pad($name, 32, 's'), 'title' => $name];
        $codes = [];
        foreach (['laptop', 'board', 'wall', 'other'] as $name) {
            $codes[$name] = $this->postJson('/api/pair/create', $body($name))->json('data.room.code');
        }
        $teacher = $this->teacher();
        $connect = fn (string $from, string $to, string $label = '') => $this->as($teacher, 'pair/join', ['code' => $codes[$to], 'manage' => true, 'title' => $label] + $body($from));
        $out = function () {
            $this->app['auth']->forgetGuards();
            $this->flushHeaders();
        };

        $connect('laptop', 'board', '5-A')->assertJsonPath('data.room.targets.0.title', '5-A')->assertJsonPath('data.room.targets.0.name', 'board')
            ->assertJsonPath('data.room.code', $codes['laptop'])->assertJsonPath('data.room.is_owner', true);
        $connect('laptop', 'wall')->assertJsonCount(2, 'data.room.targets');
        $out();

        // The managed device keeps its code, learns who manages it, and shares both ways.
        $seen = $this->postJson('/api/pair/info', $body('board'))->assertJsonPath('data.room.code', $codes['board'])
            ->assertJsonPath('data.room.manager.email', $teacher->email)->assertJsonPath('data.room.manager.ip', '127.0.0.1');
        $room = $seen->json('data.room.id');
        // Enough about each device to choose the one that is heard.
        $seen->assertJsonPath('data.room.devices.1.via', 'managed')->assertJsonPath('data.room.devices.1.kind', 'screen');
        foreach (['TeacherTooly (Android 14)' => 'app', 'Mozilla/5.0 (Linux; Android 14; K) Chrome/140.0.0.0 Mobile Safari/537.36' => 'phone', 'Mozilla/5.0 (Linux; Android 11; IFP) Chrome/140.0.0.0 Safari/537.36' => 'screen'] as $agent => $kind) {
            // What a device is gets noted again after a while.
            $this->travel(10)->seconds();
            $this->postJson('/api/pair/info', $body('board'), ['User-Agent' => $agent])->assertJsonPath('data.room.devices.1.kind', $kind);
        }
        $this->travelBack();
        $this->postJson('/api/pair/sync', $body('laptop') + ['since' => 0, 'changes' => [['key' => 'notes:1', 'value' => '"a"']]]);
        $this->postJson('/api/pair/sync', $body('board') + ['since' => 0, 'room' => $room])->assertJsonPath('data.changes.0.value', '"a"');
        $this->postJson('/api/pair/sync', $body('board') + ['since' => 0, 'room' => $room, 'changes' => [['key' => 'notes:2', 'value' => '"b"']]]);
        $this->postJson('/api/pair/sync', $body('laptop') + ['since' => 1])->assertJsonPath('data.changes.0.value', '"b"');
        $this->postJson('/api/pair/sync', $body('wall') + ['since' => 0])->assertJsonCount(2, 'data.changes');

        // A managing device cannot be connected to, and a managed one is taken.
        $connect('other', 'laptop')->assertJsonPath('message', 'busy');
        $connect('other', 'board')->assertJsonPath('message', 'busy');

        // Switched off, the device is on its own again; what it meant for the manager is refused.
        $ids = collect($this->as($teacher, 'pair/info', $body('laptop'))->json('data.room.targets'))->pluck('id');
        $this->as($teacher, 'pair/active', ['id' => $ids[0], 'active' => false] + $body('laptop'))->assertJsonPath('data.room.targets.0.active', false);
        $out();
        $this->postJson('/api/pair/sync', $body('board') + ['since' => 0, 'room' => $room, 'changes' => [['key' => 'notes:3', 'value' => '"c"']]])->assertJsonPath('message', 'room_changed');
        $this->postJson('/api/pair/info', $body('board'))->assertJsonPath('data.room.is_owner', true)->assertJsonPath('data.room.manager', null);

        // With everything switched off, the manager can be connected to.
        $this->as($teacher, 'pair/active', ['id' => $ids[1], 'active' => false] + $body('laptop'));
        $connect('other', 'laptop')->assertJsonPath('status', true);
        $this->as($teacher, 'pair/active', ['id' => $ids[1], 'active' => true] + $body('laptop'))->assertJsonPath('message', 'managed');
        $this->as($teacher, 'pair/release', $body('other'))->assertJsonCount(0, 'data.room.targets')->assertJsonPath('data.room.code', $codes['other']);
    }

    public function test_a_managed_board_takes_nobody_into_its_own_room(): void
    {
        $body = fn (string $name) => ['device_id' => str_pad($name, 20, '0'), 'secret' => str_pad($name, 32, 's')];
        $teacher = $this->teacher();
        // The board is signed in, so its room is the account's.
        $code = $this->as($teacher, 'pair/create', $body('board'))->json('data.room.code');
        $this->as($teacher, 'pair/join', ['code' => $code] + $body('early'))->assertJsonPath('status', true);
        $this->as($teacher, 'pair/sync', ['since' => 0] + $body('early'))->assertJsonPath('data.away', false);
        $link = $this->as($teacher, 'pair/join', ['code' => $code, 'manage' => true] + $body('laptop'))->json('data.room.targets.0.id');
        // One that was already there is told the board is away.
        $this->as($teacher, 'pair/sync', ['since' => 0] + $body('early'))->assertJsonPath('data.away', true);

        // It shows the manager's board now: its own room is not on any screen.
        $this->as($teacher, 'pair/join', ['code' => $code] + $body('phone'))->assertJsonPath('message', 'busy');
        $this->as($teacher, 'pair/info', $body('phone'))->assertJsonPath('data.room', null);

        $this->as($teacher, 'pair/active', ['id' => $link, 'active' => false] + $body('laptop'))->assertJsonPath('status', true);
        $this->as($teacher, 'pair/info', $body('phone'))->assertJsonPath('data.room.via', 'account');
        $this->as($teacher, 'pair/join', ['code' => $code] + $body('tablet'))->assertJsonCount(4, 'data.room.devices');
        $this->as($teacher, 'pair/sync', ['since' => 0] + $body('early'))->assertJsonPath('data.away', false);
    }

    public function test_a_connected_device_is_named_without_asking(): void
    {
        $teacher = $this->teacher();
        $body = fn (string $name, string $given = '') => ['device_id' => str_pad($name, 20, '0'), 'secret' => str_repeat($name[0], 32), 'device_name' => $given];
        $windows = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/158.0 Safari/537.36';
        $code = fn (string $name, string $given = '') => $this->withHeader('User-Agent', $windows)->postJson('/api/pair/create', $body($name, $given))->json('data.room.code');
        $connect = fn (string $code) => $this->as($teacher, 'pair/join', ['code' => $code, 'manage' => true] + $body('phone'));

        $connect($code('board'))->assertJsonPath('data.room.targets.0.title', 'Windows · Chrome');
        $connect($code('second'))->assertJsonPath('data.room.targets.1.title', 'Windows · Chrome 2');
        $third = $connect($code('third', 'SINIF-PC'))->assertJsonPath('data.room.targets.2.title', 'SINIF-PC');
        // The name given later in the list stays, also after connecting again.
        $this->as($teacher, 'pair/rename', ['id' => $third->json('data.room.targets.2.id'), 'title' => 'Tahta'] + $body('phone'));
        $connect($code('third', 'SINIF-PC'))->assertJsonPath('data.room.targets.2.title', 'Tahta');
    }

    public function test_a_price_starts_on_its_day_and_a_discount_runs_between_two(): void
    {
        $admin = $this->teacher('admin@example.com', 'free', true);
        $day = fn (int $days) => now()->addDays($days)->toDateString();
        $shown = fn () => $this->flushHeaders()->postJson('/api/plans/info')->assertJsonPath('status', true);
        $pro = fn (int $days, float $yearly) => $this->as($admin, 'admin/price_save', ['plan' => 'pro', 'start_date' => $day($days), 'monthly' => 5, 'yearly' => $yearly])->assertJsonPath('status', true);

        $shown()->assertJsonPath('data.pro.yearly', 29)->assertJsonPath('data.corporate.min_users', 5)->assertJsonPath('data.corporate.max_users', 50)->assertJsonPath('data.corporate.tiers.3.price', 12);
        $pro(-10, 40);
        $pro(10, 50);
        $shown()->assertJsonPath('data.pro.yearly', 40);
        $this->travelTo(now()->addDays(10));
        $shown()->assertJsonPath('data.pro.yearly', 50);
        $this->travelBack();

        $tiers = [['upto' => 5, 'price' => 25], ['upto' => 15, 'price' => 20], ['upto' => 99, 'price' => 12]];
        $save = fn (array $tiers) => $this->as($admin, 'admin/price_save', ['plan' => 'corporate', 'start_date' => $day(0), 'min_users' => 4, 'max_users' => 40, 'tiers' => $tiers]);
        $save($tiers)->assertJsonPath('status', true);
        // The last step takes everyone above the one before.
        $shown()->assertJsonPath('data.corporate.min_users', 4)->assertJsonPath('data.corporate.max_users', 40)->assertJsonPath('data.corporate.tiers.2.upto', null);
        $save([['upto' => 15, 'price' => 25], ['upto' => 5, 'price' => 20], ['price' => 12]])->assertJsonPath('message', 'bad_tiers');

        $discount = fn (string $name, int $percent, string $plan, int $from, int $to) => $this->as($admin, 'admin/discount_save', ['name' => $name, 'percent' => $percent, 'plan' => $plan, 'start_date' => $day($from), 'end_date' => $day($to)])->assertJsonPath('status', true);
        $discount('over', 50, 'all', -9, -1);
        $discount('later', 60, 'all', 1, 9);
        $shown()->assertJsonPath('data.pro.discount', null);
        $discount('now', 10, 'all', 0, 0);
        $discount('schools', 20, 'corporate', -1, 1);
        $shown()->assertJsonPath('data.pro.discount.percent', 10)->assertJsonPath('data.corporate.discount.percent', 20);
        // Only the panel changes prices.
        $this->app['auth']->forgetGuards();
        $this->flushHeaders()->postJson('/api/admin/price_save', ['plan' => 'pro'])->assertJsonMissingPath('data.prices');
    }

    public function test_devices_pair_and_share_the_screen(): void
    {
        $device = fn (string $name) => ['device_id' => str_pad($name, 20, '0'), 'secret' => str_pad($name, 32, 's'), 'title' => $name];
        $pair = fn (string $action, string $name, array $body = []) => $action === 'join' ? $this->join($body + $device($name)) : $this->postJson("/api/pair/$action", $body + $device($name));

        $code = $pair('create', 'board')->assertJsonPath('data.room.is_owner', true)->json('data.room.code');
        $this->assertMatchesRegularExpression('/^\d{8}$/', $code);
        $pair('join', 'phone', ['code' => '0000'])->assertJsonPath('message', 'bad_code');
        $joined = $pair('join', 'phone', ['code' => $code]);
        $joined->assertJsonPath('data.room.code', null)->assertJsonCount(2, 'data.room.devices');

        $pair('sync', 'board', ['since' => 0, 'changes' => [['key' => 'notes:1', 'value' => '{"text":"Ali"}']]])->assertJsonPath('data.seq', 1);
        $pair('sync', 'phone', ['since' => 0])->assertJsonPath('data.changes.0.value', '{"text":"Ali"}');
        $this->assertStringNotContainsString('Ali', DB::table('pair_states')->value('value'));
        $pair('sync', 'phone', ['since' => 1, 'changes' => [['key' => 'notes:1', 'value' => null]]]);
        $pair('sync', 'board', ['since' => 1])->assertJsonPath('data.changes.0.value', null);
        $this->postJson('/api/pair/sync', ['since' => 0, 'secret' => str_repeat('x', 32)] + $device('phone'))->assertJsonPath('message', 'not_paired');

        $pair('remove', 'phone', ['id' => 1])->assertJsonPath('message', 'forbidden');
        $pair('remove', 'board', ['id' => $joined->json('data.room.me')])->assertJsonCount(1, 'data.room.devices');
        $pair('sync', 'phone', ['since' => 0])->assertJsonPath('message', 'not_paired');

        $pair('join', 'phone', ['code' => $code])->assertJsonPath('status', true);
        $next = $pair('new_code', 'board')->assertJsonCount(1, 'data.room.devices')->json('data.room.code');
        $this->assertNotSame($code, $next);
        $pair('join', 'phone', ['code' => $code])->assertJsonPath('message', 'bad_code');
        $pair('leave', 'board')->assertJsonPath('data.room', null);
        $this->assertDatabaseCount('pair_rooms', 0);
    }

    public function test_paired_devices_share_a_pdf(): void
    {
        Storage::fake('local');
        $board = ['device_id' => str_repeat('a', 32), 'secret' => str_repeat('b', 64)];
        $phone = ['device_id' => str_repeat('c', 32), 'secret' => str_repeat('d', 64)];
        $stranger = ['device_id' => str_repeat('e', 32), 'secret' => str_repeat('f', 64)];
        $code = $this->postJson('/api/pair/create', $board)->json('data.room.code');
        $this->join($phone + ['code' => $code]);
        $this->postJson('/api/pair/create', $stranger);

        $upload = fn (array $device, string $content) => $this->post('/api/pair/upload', $device + ['file' => UploadedFile::fake()->createWithContent('a.pdf', $content)]);
        $upload($phone, '<html>')->assertJsonPath('message', 'bad_file');
        $upload($phone, '%PDF-' . str_repeat('x', 26 * 1024 * 1024))->assertJsonPath('message', 'too_large');
        $file = $upload($phone, '%PDF-1.4 hello')->assertJsonPath('status', true)->json('data.file');

        $answer = $this->postJson('/api/pair/file', $board + ['file' => $file]);
        $answer->assertHeader('Content-Type', 'application/pdf');
        $this->assertSame('%PDF-1.4 hello', $answer->streamedContent());
        $this->postJson('/api/pair/file', $stranger + ['file' => $file])->assertJsonPath('message', 'not_found');
        $this->postJson('/api/pair/file', $board + ['file' => '../' . $file])->assertJsonPath('message', 'not_found');

        $this->postJson('/api/pair/leave', $board);
        $this->assertSame([], Storage::disk('local')->allFiles('pair'));
    }

    public function test_only_the_owner_sees_what_the_paired_devices_are(): void
    {
        $owner = ['device_id' => str_repeat('c', 32), 'secret' => str_repeat('d', 64)];
        $guest = ['device_id' => str_repeat('e', 32), 'secret' => str_repeat('f', 64)];
        $code = $this->postJson('/api/pair/create', $owner)->json('data.room.code');
        $this->withHeader('User-Agent', 'GuestBrowser/1')->join($guest + ['code' => $code])
            ->assertJsonPath('data.room.devices.1.ip', null)->assertJsonPath('data.room.devices.1.user_agent', null);
        $this->postJson('/api/pair/info', $owner)
            ->assertJsonPath('data.room.devices.1.user_agent', 'GuestBrowser/1')->assertJsonPath('data.room.devices.1.ip', '127.0.0.1');
    }

    public function test_an_account_remembers_the_pairing(): void
    {
        $teacher = $this->teacher();
        $body = fn (string $name) => ['device_id' => str_pad($name, 20, '0'), 'secret' => str_pad($name, 32, 's')];
        $this->as($teacher, 'pair/create', $body('home'))->assertJsonPath('data.room.is_owner', true);
        // One sign-in for the school's computer: a new one would bring it back.
        $school = $teacher->createToken('test')->plainTextToken;
        $info = function () use ($school, $body) {
            $this->app['auth']->forgetGuards();

            return $this->withToken($school)->postJson('/api/pair/info', $body('school'));
        };
        $joined = $info()->assertJsonPath('data.room.via', 'account');
        $this->as($teacher, 'pair/remove', ['id' => $joined->json('data.room.me')] + $body('home'));
        $info()->assertJsonPath('data.room', null);
    }

    public function test_the_admin_chooses_how_paired_devices_sync(): void
    {
        $device = ['device_id' => str_repeat('a', 32), 'secret' => str_repeat('b', 64)];
        $this->postJson('/api/pair/create', $device)->assertJsonPath('status', true);
        $this->postJson('/api/pair/sync', $device + ['since' => 0])->assertJsonPath('data.socket', null);

        $this->as($this->teacher(), 'admin/sync_settings_save', ['method' => 'websocket'])->assertJsonPath('message', 'forbidden');
        $admin = $this->teacher('admin@example.com', 'free', true);
        $this->as($admin, 'admin/sync_settings')->assertJsonPath('data.method', 'polling');
        $this->as($admin, 'admin/sync_settings_save', ['method' => 'pigeon'])->assertJsonPath('message', 'bad_request');
        $this->as($admin, 'admin/sync_settings_save', ['method' => 'websocket'])->assertJsonPath('data.method', 'websocket');
        $this->postJson('/api/pair/sync', $device + ['since' => 0])->assertJsonPath('data.socket', config('project.socket_url'));
    }

    public function test_socket_frames(): void
    {
        $mask = 'abcd';
        $text = '{"x":1}';
        $frame = "\x81" . chr(0x80 | strlen($text)) . $mask . ($text ^ str_repeat($mask, 2));
        $buffer = substr($frame, 0, 5);
        $this->assertNull(PairSocket::decode($buffer));
        $buffer = $frame . 'rest';
        $this->assertSame([1, $text], PairSocket::decode($buffer));
        $this->assertSame('rest', $buffer);
        $buffer = "\x81\x02hi";
        $this->assertSame([8, ''], PairSocket::decode($buffer));
        $this->assertSame("\x81\x02hi", PairSocket::encode('hi'));
    }

    public function test_console_commands(): void
    {
        $this->teacher();
        $this->artisan('ftt:admin ayse@example.com')->assertSuccessful();
        $this->artisan('ftt:plan ayse@example.com pro')->assertSuccessful();
        $this->assertTrue(Users::first()->isAdmin() && Users::first()->isPro());
    }

    // Stored in UTC, counted on the clock of whoever is looking.
    public function test_days_and_hours_follow_the_viewers_time_zone(): void
    {
        $this->travelTo('2026-12-05 12:00:00');
        $admin = $this->teacher('yonetici@example.com', 'free', true);
        $member = $this->teacher();
        DB::table('usage_logs')->insert([
            'uid' => str_repeat('a', 32), 'visitor_id' => 'v1', 'session_id' => 's1', 'tool_code' => 'timer', 'event' => 'open',
            'create_date' => '2026-12-04 22:30:00',
        ]);
        $range = ['from' => '2026-12-05', 'to' => '2026-12-05'];

        // 22:30 UTC on the 4th is 01:30 on Saturday the 5th in Istanbul.
        $this->withHeader('X-Timezone', 'Europe/Istanbul')->as($admin, 'admin/dashboard', $range)
            ->assertJsonPath('data.unit', 'hour')->assertJsonPath('data.series.0.bucket', 1)->assertJsonPath('data.hours.0.hour', 1)->assertJsonPath('data.hours.0.weekday', 6);
        $this->withHeader('X-Timezone', 'UTC')->as($admin, 'admin/dashboard', $range)->assertJsonPath('data.series', []);

        // Pro ends with the member's day, not the admin's.
        $this->withHeader('X-Timezone', 'America/New_York')->as($member, 'profile/info')->assertJsonPath('status', true);
        $this->assertSame('America/New_York', $member->fresh()->timezone);
        $this->withHeader('X-Timezone', 'Europe/Istanbul')->as($admin, 'admin/user_plan', ['id' => $member->id, 'plan' => 'pro', 'note' => 'test', 'pro_until' => '2026-12-31'])
            ->assertJsonPath('status', true);
        $this->assertSame('2027-01-01 04:59:59', $member->fresh()->pro_until->format('Y-m-d H:i:s'));
    }

    // Each side of a pairing sees who is at the other: name, e-mail, device, system, address.
    public function test_each_side_of_a_pairing_sees_who_is_at_the_other(): void
    {
        $teacher = $this->teacher('ayse@example.com');
        $teacher->forceFill(['name' => 'Ayşe'])->save();
        $body = fn (string $name, string $computer) => ['device_id' => str_pad($name, 16, '-'), 'secret' => str_repeat($name[0], 32), 'device_name' => $computer];

        $code = $this->postJson('/api/pair/create', $body('board', 'SINIF-PC'))->json('data.room.code');
        $this->as($teacher, 'pair/join', ['code' => $code, 'manage' => true, 'title' => 'Tahta'] + $body('laptop', 'UBPC'))
            ->assertJsonPath('data.room.targets.0.title', 'Tahta')
            ->assertJsonPath('data.room.targets.0.name', 'SINIF-PC')
            ->assertJsonPath('data.room.targets.0.email', null);

        $this->app['auth']->forgetGuards();
        $this->flushHeaders()->postJson('/api/pair/info', $body('board', 'SINIF-PC'))
            ->assertJsonPath('data.room.manager.person', 'Ayşe')
            ->assertJsonPath('data.room.manager.email', 'ayse@example.com')
            ->assertJsonPath('data.room.manager.name', 'UBPC')
            ->assertJsonPath('data.room.manager.ip', '127.0.0.1');
    }
}
