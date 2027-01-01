<?php

namespace Tests\Feature;

use App\Code\Repositories\LiveClass;
use App\Code\Services\Visibility;
use App\Models\auth\Users;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

// Live participation: one teacher's device and several students, none with an account.
class LiveTest extends TestCase
{
    private array $host = ['device_id' => 'tahta-0000000000000000', 'secret' => 'cok-gizli-bir-anahtar'];

    private function teacher(string $action, array $body = [], ?array $host = null)
    {
        return $this->postJson("/api/live/$action", ($host ?? $this->host) + $body);
    }

    private function open(string $kind = 'livequiz', array $settings = []): array
    {
        return $this->teacher('open', ['kind' => $kind, 'settings' => $settings])->assertJsonPath('status', true)->json('data');
    }

    private function join(string $code, string $name): string
    {
        return $this->postJson('/api/live/join', ['code' => $code, 'name' => $name])->assertJsonPath('status', true)->json('data.token');
    }

    private function student(string $action, string $token, array $body = [])
    {
        return $this->postJson("/api/live/$action", ['token' => $token] + $body);
    }

    public function test_a_quiz_from_opening_to_the_end(): void
    {
        $session = $this->open();
        $this->postJson('/api/live/find', ['code' => $session['code']])->assertJsonPath('data.kind', 'livequiz');
        $this->postJson('/api/live/join', ['code' => '000000', 'name' => 'Ada'])->assertJsonPath('message', 'bad_code');
        $this->postJson('/api/live/join', ['code' => $session['code'], 'name' => "  \n "])->assertJsonPath('message', 'bad_name');
        $ada = $this->join($session['code'], 'Ada');
        $can = $this->join($session['code'], 'Can');
        // Two with one nickname can be told apart.
        $this->postJson('/api/live/join', ['code' => $session['code'], 'name' => 'ada'])->assertJsonPath('data.name', 'ada 2');

        // Nothing is open yet.
        $this->student('answer', $ada, ['round' => 'q1', 'value' => 1])->assertJsonPath('message', 'closed');
        $this->teacher('show', ['id' => $session['id'], 'view' => ['text' => 'Başkent?', 'options' => ['İzmir', 'Ankara']], 'round' => 'q1', 'seconds' => 20])->assertJsonPath('status', true);
        $look = $this->student('look', $ada, ['rev' => 0])->assertJsonPath('data.view.text', 'Başkent?')->assertJsonPath('data.round', 'q1')->assertJsonPath('data.sent', 0);
        $this->assertGreaterThan($look->json('data.now') + 15000, $look->json('data.ends'));
        // Unchanged: nothing is sent again.
        $this->assertNull($this->student('look', $ada, ['rev' => $look->json('data.rev')])->json('data.view'));

        $this->student('answer', $ada, ['round' => 'q1', 'value' => 1])->assertJsonPath('status', true);
        $this->student('answer', $ada, ['round' => 'q1', 'value' => 0])->assertJsonPath('message', 'answered');
        $this->student('answer', $can, ['round' => 'q1', 'value' => 0])->assertJsonPath('status', true);
        $seen = $this->teacher('watch', ['id' => $session['id'], 'since' => 0]);
        $this->assertSame(['Ada', 'Can', 'ada 2'], collect($seen->json('data.people'))->pluck('name')->all());
        $this->assertSame([1, 0], collect($seen->json('data.answers'))->pluck('value')->all());
        $this->assertSame([], $this->teacher('watch', ['id' => $session['id'], 'since' => $seen->json('data.answers.1.id')])->json('data.answers'));
        // Kept encrypted.
        $this->assertStringNotContainsString('Ada', DB::table('live_people')->pluck('name')->implode(' '));

        // A lost connection: the same token goes on where it was.
        $this->student('look', $ada, ['rev' => 0])->assertJsonPath('data.sent', 1);
        $this->teacher('end', ['id' => $session['id']])->assertJsonPath('data.ended', true);
        $this->student('answer', $can, ['round' => 'q1', 'value' => 1])->assertJsonPath('message', 'closed');
        $this->student('look', $can)->assertJsonPath('data.ended', true);
        $this->postJson('/api/live/find', ['code' => $session['code']])->assertJsonPath('message', 'bad_code');
    }

    public function test_time_runs_out_on_the_server(): void
    {
        $session = $this->open();
        $ada = $this->join($session['code'], 'Ada');
        $this->teacher('show', ['id' => $session['id'], 'view' => [], 'round' => 'q1', 'seconds' => 5]);
        $this->travel(6)->seconds();
        $this->student('answer', $ada, ['round' => 'q1', 'value' => 1])->assertJsonPath('message', 'closed');
    }

    public function test_sessions_are_apart_from_each_other(): void
    {
        $mine = $this->open();
        $other = ['device_id' => 'baska-0000000000000000', 'secret' => 'bambaska-bir-anahtar1'];
        $theirs = $this->teacher('open', ['kind' => 'livequiz'], $other)->json('data');
        $ada = $this->join($mine['code'], 'Ada');
        $this->join($theirs['code'], 'Ece');
        foreach (['watch', 'show', 'lock', 'person', 'drop', 'end'] as $action) {
            $this->teacher($action, ['id' => $mine['id'], 'view' => []], $other)->assertJsonPath('message', 'not_found');
            $this->teacher($action, ['id' => $mine['id'], 'view' => []], ['secret' => 'yanlis-bir-anahtar-1'] + $this->host)->assertJsonPath('message', 'not_found');
        }
        $this->teacher('show', ['id' => $theirs['id'], 'view' => ['x' => 1], 'round' => 'z'], $other);
        // Ada's token is of the first session only.
        $this->student('answer', $ada, ['round' => 'z', 'value' => 1])->assertJsonPath('message', 'closed');
        $this->assertSame(['Ada'], collect($this->teacher('watch', ['id' => $mine['id']])->json('data.people'))->pluck('name')->all());
        $this->student('look', str_repeat('x', 40))->assertJsonPath('message', 'gone');
    }

    public function test_an_anonymous_box_names_nobody(): void
    {
        $session = $this->open('questionbox', ['anonymous' => true]);
        $someone = $this->join($session['code'], '');
        $this->teacher('show', ['id' => $session['id'], 'view' => [], 'round' => 'box', 'max' => 2]);
        $this->student('answer', $someone, ['round' => 'box', 'value' => 'Neden?'])->assertJsonPath('data.sent', 1);
        $this->student('answer', $someone, ['round' => 'box', 'value' => 'Nasıl?'])->assertJsonPath('data.sent', 2);
        $this->student('answer', $someone, ['round' => 'box', 'value' => 'Üç'])->assertJsonPath('message', 'answered');
        $seen = $this->teacher('watch', ['id' => $session['id']]);
        $this->assertSame([null, null], collect($seen->json('data.answers'))->pluck('person')->all());
        $this->assertSame(0, DB::table('live_answers')->where('session_id', $session['id'])->whereNotNull('person_id')->count());
        $this->teacher('drop', ['id' => $session['id'], 'answer' => $seen->json('data.answers.0.id')]);
        $this->assertSame(['Nasıl?'], collect($this->teacher('watch', ['id' => $session['id']])->json('data.answers'))->pluck('value')->all());
    }

    public function test_the_teacher_decides_who_is_in(): void
    {
        $session = $this->open('studentboard', ['approve' => true]);
        $ada = $this->join($session['code'], 'Ada');
        $this->teacher('show', ['id' => $session['id'], 'view' => ['task' => 'Çiz'], 'round' => 'd1']);
        $this->assertNull($this->student('look', $ada)->assertJsonPath('data.state', 'waiting')->json('data.view'));
        $this->student('answer', $ada, ['round' => 'd1', 'value' => 'x'])->assertJsonPath('message', 'waiting');
        $person = $this->teacher('watch', ['id' => $session['id']])->json('data.people.0.id');
        $this->teacher('person', ['id' => $session['id'], 'person' => $person, 'state' => 'in']);
        $this->student('answer', $ada, ['round' => 'd1', 'value' => str_repeat('x', 50000)])->assertJsonPath('message', 'too_large');
        $this->student('answer', $ada, ['round' => 'd1', 'value' => 'x'])->assertJsonPath('status', true);
        $this->teacher('person', ['id' => $session['id'], 'person' => $person, 'state' => 'out']);
        $this->student('look', $ada)->assertJsonPath('message', 'gone');
        $this->teacher('lock', ['id' => $session['id'], 'locked' => true]);
        $this->postJson('/api/live/join', ['code' => $session['code'], 'name' => 'Geç'])->assertJsonPath('message', 'locked');
    }

    public function test_switched_off_or_old_sessions_are_gone(): void
    {
        $session = $this->open('wordcloud');
        $ada = $this->join($session['code'], 'Ada');
        $admin = Users::add('yonetici@example.com', 'gizli-sifre', '', 'tr');
        Visibility::switch(['tool:wordcloud'], false, $admin);
        $this->teacher('open', ['kind' => 'wordcloud'])->assertJsonPath('message', 'tool_off');
        $this->teacher('watch', ['id' => $session['id']])->assertJsonPath('message', 'tool_off');
        $this->student('look', $ada)->assertJsonPath('message', 'gone');
        Visibility::switch(['tool:wordcloud'], true, $admin);
        $this->teacher('end', ['id' => $session['id']]);
        LiveClass::sweep();
        $this->assertDatabaseHas('live_sessions', ['id' => $session['id']]);
        $this->travel(25)->hours();
        LiveClass::sweep();
        $this->assertDatabaseMissing('live_sessions', ['id' => $session['id']]);
        $this->assertSame(0, DB::table('live_people')->where('session_id', $session['id'])->count());
    }
}
