<?php

namespace Tests\Feature;

use App\Code\Services\Visibility;
use App\Models\auth\Users;
use App\Models\PairDevices;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

// The admin's switches for modules and tools, and what the server itself refuses because of them.
class ModulesTest extends TestCase
{
    private function user(string $email, bool $admin = false): Users
    {
        $user = Users::add($email, 'gizli-sifre', '', 'tr');
        $user->type_id = $admin ? Users::TYPE_ADMIN : Users::TYPE_TEACHER;
        $user->save();

        return $user;
    }

    private function admin(Users $user, string $action, array $body = [])
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('test', [Users::PANEL])->plainTextToken)->postJson("/api/admin/$action", $body);
    }

    public function test_everything_is_on_until_an_admin_says_otherwise(): void
    {
        $this->postJson('/api/plans/visibility')->assertOk()->assertJsonPath('data.modules', ['board' => true, 'lab' => true, 'studio' => true])->assertJsonPath('data.off', []);
        $this->get('/lab')->assertOk()->assertSee('tt-visibility', false)->assertSee('index', false);
    }

    public function test_only_an_admin_switches_and_every_change_is_noted(): void
    {
        $this->admin($this->user('ogretmen@example.com'), 'modules_switch', ['targets' => ['tool:quiz'], 'enabled' => false])->assertJsonPath('status', false);
        $this->assertSame([], Visibility::shown()['off']);

        $admin = $this->user('yonetici@example.com', true);
        $this->admin($admin, 'modules_switch', ['targets' => ['tool:quiz', 'tool:timer'], 'enabled' => false])->assertJsonPath('status', true);
        $this->assertEqualsCanonicalizing(['quiz', 'timer'], Visibility::shown()['off']);
        $rev = Visibility::shown()['rev'];
        // The same again changes and notes nothing.
        $this->admin($admin, 'modules_switch', ['targets' => ['tool:quiz'], 'enabled' => false]);
        $this->assertSame($rev, Visibility::shown()['rev']);
        $this->assertDatabaseHas('tool_visibility_log', ['user_id' => $admin->id, 'email' => $admin->email, 'target' => 'tool:quiz', 'old_value' => 1, 'new_value' => 0]);
        $this->admin($admin, 'modules')->assertJsonPath('data.log.0.email', $admin->email);
        // Names that do not exist are refused, and with them the whole request.
        $this->admin($admin, 'modules_switch', ['targets' => ['tool:quiz', 'tool:yok'], 'enabled' => true])->assertJsonPath('message', 'bad_request');
        $this->assertFalse(Visibility::tool('quiz'));
    }

    public function test_a_module_hides_its_tools_and_leaves_their_own_switches(): void
    {
        $admin = $this->user('yonetici@example.com', true);
        $this->admin($admin, 'modules_switch', ['targets' => ['tool:fractions'], 'enabled' => false]);
        $this->admin($admin, 'modules_switch', ['targets' => ['module:lab'], 'enabled' => false]);
        $this->assertFalse(Visibility::tool('numberline'));
        $this->assertTrue(Visibility::tool('timer'));
        $this->assertStringContainsString('noindex', $this->get('/lab')->assertOk()->getContent());
        $this->assertStringNotContainsString('teachertooly.com/lab<', $this->get('/sitemap.xml')->getContent());
        $this->admin($admin, 'modules_switch', ['targets' => ['module:lab'], 'enabled' => true]);
        $this->assertTrue(Visibility::tool('numberline'));
        $this->assertFalse(Visibility::tool('fractions'));
        $this->assertStringContainsString('teachertooly.com/lab<', $this->get('/sitemap.xml')->getContent());
    }

    public function test_a_page_reads_the_switches_once_however_many_tools_it_lists(): void
    {
        $reads = 0;
        \Illuminate\Support\Facades\Event::listen([\Illuminate\Cache\Events\CacheHit::class, \Illuminate\Cache\Events\CacheMissed::class], function (object $event) use (&$reads) {
            $reads += $event->key === 'tool-visibility' ? 1 : 0;
        });
        foreach (['/', '/tools/spotify-music', '/sitemap.xml'] as $page) {
            $reads = 0;
            $this->get($page)->assertOk();
            $this->assertSame(1, $reads, $page);
        }
    }

    public function test_a_tool_that_is_off_has_no_page(): void
    {
        $this->get('/tools/timer')->assertOk();
        $this->admin($this->user('yonetici@example.com', true), 'modules_switch', ['targets' => ['tool:timer'], 'enabled' => false]);
        $this->get('/tools/timer')->assertNotFound();
        $this->assertStringNotContainsString('tools/timer', $this->get('/sitemap.xml')->getContent());
    }

    private function device(string $name): array
    {
        return ['device_id' => str_pad($name, 20, '0'), 'secret' => str_repeat('s', 20) . $name];
    }

    private function pair(): array
    {
        $this->app['auth']->forgetGuards();
        $this->withHeaders(['Authorization' => '']);
        $owner = $this->device('tahta');
        $screen = $this->device('ekran');
        $room = $this->postJson('/api/pair/create', $owner)->json('data.room');
        $this->postJson('/api/pair/create', $screen);
        // Put in the room directly: joining needs a Pro account, which is not what is tested here.
        $joined = PairDevices::create(['room_id' => $room['id'], 'device_key' => $screen['device_id'], 'secret_hash' => hash('sha256', $screen['secret']), 'is_owner' => false, 'via' => 'code', 'status' => 1, 'active' => true, 'last_seen_date' => now(), 'create_date' => now()]);

        return [$owner, $screen, $joined->id];
    }

    private function sync(array $device, array $changes = [], int $since = 0)
    {
        return $this->postJson('/api/pair/sync', $device + ['since' => $since, 'changes' => collect($changes)->map(fn (mixed $value, string $key) => ['key' => $key, 'value' => is_string($value) ? $value : json_encode($value)])->values()->all()]);
    }

    public function test_a_tool_that_is_off_can_not_be_opened_from_a_paired_device(): void
    {
        [$owner, $phone] = $this->pair();
        Visibility::switch(['tool:quiz', 'tool:dicecoin'], false, $this->user('yonetici@example.com', true));
        $answer = $this->sync($phone, ['cmd:tool' => ['tool' => 'quiz', 'action' => 'open'], 'tool:quiz' => ['a' => 1], 'tool:dice' => ['a' => 1], 'panel:quiz' => ['x' => 1], 'tool:timer' => ['a' => 1]]);
        $answer->assertJsonPath('status', true)->assertJsonPath('data.tools', Visibility::shown()['rev']);
        $this->assertSame(['tool:timer'], collect($this->sync($owner)->json('data.changes'))->pluck('key')->all());
        $this->sync($phone, ['cmd:tool' => ['tool' => 'timer', 'action' => 'open']]);
        $this->assertContains('cmd:tool', collect($this->sync($owner)->json('data.changes'))->pluck('key')->all());
    }

    public function test_a_viewing_screen_sends_nothing_and_is_not_sent_what_is_private(): void
    {
        [$owner, $screen, $id] = $this->pair();
        // Only the owner says so.
        $this->postJson('/api/pair/role', $screen + ['id' => $id, 'role' => 'full'])->assertJsonPath('message', 'forbidden');
        $this->postJson('/api/pair/role', $owner + ['id' => $id, 'role' => 'view'])->assertJsonPath('status', true);
        $this->postJson('/api/pair/info', $screen)->assertJsonPath('data.room.role', 'view');
        $this->sync($owner, ['tool:quiz' => ['shown' => 1], 'priv:quiz' => ['answer' => 'B'], 'remote:quiz' => ['x' => 1], 'cmd:tool' => ['tool' => 'quiz']]);
        $this->sync($screen, ['tool:timer' => ['a' => 1]])->assertJsonPath('status', true)->assertJsonPath('data.role', 'view');
        $this->assertSame(['tool:quiz'], collect($this->sync($screen)->json('data.changes'))->pluck('key')->all());
        $this->assertSame(0, DB::table('pair_states')->where('state_key', 'tool:timer')->count());
        $this->postJson('/api/pair/role', $owner + ['id' => $id, 'role' => 'full']);
        $this->assertContains('priv:quiz', collect($this->sync($screen)->json('data.changes'))->pluck('key')->all());
    }
}
