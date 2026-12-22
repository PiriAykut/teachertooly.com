<?php

namespace Tests\Feature;

use App\Models\auth\Users;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AnalyticsTest extends TestCase
{
    private function as(Users $user, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();
        (fn () => $this->terminatingCallbacks = [])->call($this->app);

        return $this->withToken($user->createToken('test')->plainTextToken)->postJson("/api/$path", $body, ['X-Timezone' => 'Europe/Istanbul']);
    }

    private function used(Users $user, string $tool, string $event, $at, ?int $duration = null): void
    {
        DB::table('usage_logs')->insert([
            'uid' => uniqid('', true), 'tool_code' => $tool, 'event' => $event, 'duration' => $duration,
            'user_id' => $user->id, 'visitor_id' => 'v', 'session_id' => 's', 'device' => 'desktop', 'create_date' => $at,
        ]);
    }

    public function test_the_summary_counts_only_the_teachers_own_use(): void
    {
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', '', 'tr');
        $other = Users::add('baska@example.com', 'gizli-sifre', '', 'tr');
        $this->used($teacher, 'timer', 'open', now());
        $this->used($teacher, 'timer', 'open', now()->subDay());
        $this->used($teacher, 'timer', 'close', now(), 600);
        // Left open overnight: counted as four hours at most.
        $this->used($teacher, 'poll', 'close', now(), 80000);
        $this->used($teacher, 'poll', 'open', now());
        $this->used($teacher, 'visit', 'view', now());
        $this->used($other, 'timer', 'open', now());
        $this->as($teacher, 'attendance/save', ['class_id' => 'a1', 'class_name' => '5-A', 'date' => now()->toDateString(), 'marks' => [['name' => 'Bir', 'mark' => 'p'], ['name' => 'İki', 'mark' => 'a']]]);

        $range = ['from' => now()->subDays(6)->toDateString(), 'to' => now()->addDay()->toDateString()];
        $this->as($teacher, 'analytics/summary', $range)
            ->assertJsonPath('status', true)
            ->assertJsonPath('data.unit', 'day')
            ->assertJsonPath('data.totals.uses', 3)
            ->assertJsonPath('data.totals.tools', 2)
            ->assertJsonPath('data.totals.days', 2)
            ->assertJsonPath('data.totals.seconds', 15000)
            ->assertJsonPath('data.tools.0.code', 'timer')
            ->assertJsonPath('data.tools.0.uses', 2)
            ->assertJsonPath('data.year.streak', 2)
            ->assertJsonPath('data.classroom.attendance.taken', 1)
            ->assertJsonPath('data.classroom.attendance.p', 1)
            ->assertJsonPath('data.classroom.attendance.a', 1);

        $today = now('Europe/Istanbul')->toDateString();
        $this->as($teacher, 'analytics/summary', ['from' => $today, 'to' => $today])->assertJsonPath('data.unit', 'hour');
        $this->as($teacher, 'analytics/summary', ['from' => '2026-01-01', 'to' => '2026-12-31'])->assertJsonPath('data.unit', 'month');
        $this->as($teacher, 'analytics/summary', ['from' => 'dün'])->assertJsonPath('status', false);
    }

    public function test_history_keeps_names_and_links_and_can_be_forgotten(): void
    {
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', '', 'tr');
        $other = Users::add('baska@example.com', 'gizli-sifre', '', 'tr');
        $video = ['uid' => 'u1', 'tool' => 'videoplayer', 'kind' => 'youtube', 'name' => 'YouTube · abc', 'link' => 'https://www.youtube.com/watch?v=aaaaaaaaaaa', 'at' => now()->toIso8601String()];
        $file = ['uid' => 'u2', 'tool' => 'pdfviewer', 'kind' => 'pdf', 'name' => 'Deneme ödevi.pdf', 'file' => 'abc123.pdf', 'at' => now()->toIso8601String()];

        $this->as($teacher, 'analytics/history_add', ['items' => [$video, $file]])->assertJsonPath('status', true);
        // The same entry again only renames it; a new use of the same video counts twice.
        $this->as($teacher, 'analytics/history_add', ['items' => [['name' => 'Güneş sistemi'] + $video]])->assertJsonPath('status', true);
        $this->as($teacher, 'analytics/history_add', ['items' => [['uid' => 'u3', 'name' => 'Güneş sistemi'] + $video]])->assertJsonPath('status', true);

        $items = $this->as($teacher, 'analytics/history')->assertJsonCount(2, 'data.items')->json('data.items');
        $shown = collect($items)->firstWhere('kind', 'youtube');
        $this->assertSame(2, $shown['times']);
        $this->assertSame('Güneş sistemi', $shown['name']);
        $this->assertStringNotContainsString('Deneme', DB::table('tool_history')->where('uid', 'u2')->value('name'));

        $this->as($other, 'analytics/history')->assertJsonCount(0, 'data.items');
        $this->as($other, 'analytics/history_delete', ['item' => $shown['item']]);
        $this->as($teacher, 'analytics/history')->assertJsonCount(2, 'data.items');

        // Only web addresses are taken.
        $this->as($teacher, 'analytics/history_add', ['items' => [['uid' => 'u4', 'link' => 'javascript:alert(1)'] + $video]])->assertJsonPath('status', false);

        $this->as($teacher, 'analytics/history_delete')->assertJsonPath('status', false);
        $this->as($teacher, 'analytics/history_delete', ['item' => $shown['item']])->assertJsonPath('status', true);
        $this->as($teacher, 'analytics/history')->assertJsonCount(1, 'data.items');
        $this->as($teacher, 'analytics/history_delete', ['all' => true])->assertJsonPath('status', true);
        $this->as($teacher, 'analytics/history')->assertJsonCount(0, 'data.items');
    }

    public function test_the_panel_lists_who_used_which_tool(): void
    {
        $admin = Users::add('admin@example.com', 'gizli-sifre', '', 'tr');
        $admin->forceFill(['type_id' => Users::TYPE_ADMIN])->save();
        $busy = Users::add('cok@example.com', 'gizli-sifre', 'Çok', 'tr');
        $calm = Users::add('az@example.com', 'gizli-sifre', '', 'tr');
        $this->used($calm, 'timer', 'open', now());
        $this->used($calm, 'visit', 'view', now());
        foreach (['poll', 'poll', 'timer'] as $tool) {
            $this->used($busy, $tool, 'open', now());
        }
        $this->used($busy, 'poll', 'close', now(), 300);
        // Left open overnight: four hours at most.
        $this->used($busy, 'timer', 'close', now(), 80000);
        // Before the range.
        $this->used($calm, 'poll', 'open', now()->subDays(20));
        DB::table('usage_logs')->insert(['uid' => 'guest', 'tool_code' => 'poll', 'event' => 'open', 'visitor_id' => 'g', 'session_id' => 'g', 'create_date' => now()]);

        $this->app['auth']->forgetGuards();
        $ask = fn (array $body) => $this->withToken($admin->createToken('admin-panel', [Users::PANEL])->plainTextToken)->postJson('/api/admin/user_tools', $body);
        $range = ['from' => now()->subDays(6)->toDateString(), 'to' => now()->toDateString()];
        $ask($range)->assertJsonPath('status', true)
            ->assertJsonPath('data.found', 2)
            ->assertJsonPath('data.users.0.email', 'cok@example.com')
            ->assertJsonPath('data.users.0.uses', 3)
            ->assertJsonPath('data.users.0.seconds', 14700)
            ->assertJsonPath('data.users.0.tools.poll', ['uses' => 2, 'seconds' => 300])
            ->assertJsonPath('data.users.1.uses', 1)
            ->assertJsonMissingPath('data.users.1.tools.poll')
            ->assertJsonCount(2, 'data.tools');
        $ask(['tool' => 'poll'] + $range)->assertJsonPath('data.found', 1)->assertJsonCount(1, 'data.tools');
        $ask(['from' => 'dün'])->assertJsonPath('status', false);
    }
}
