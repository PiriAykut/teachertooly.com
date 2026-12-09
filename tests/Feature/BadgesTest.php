<?php

namespace Tests\Feature;

use App\Models\auth\Users;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class BadgesTest extends TestCase
{
    private const DAY = ['class_id' => 'a1', 'class_name' => '5-A', 'date' => '2026-12-07',
        'awards' => [['name' => '12 Deneme Bir', 'badge' => 'help', 'count' => 2], ['name' => '12 Deneme Bir', 'badge' => 'c-k3x9', 'count' => 1]]];

    private function send(?Users $user, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();
        (fn () => $this->terminatingCallbacks = [])->call($this->app);
        $request = $user ? $this->withToken($user->createToken('test')->plainTextToken) : $this->withoutToken();

        return $request->postJson("/api/$path", $body);
    }

    public function test_each_class_keeps_its_own_days(): void
    {
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', '', 'tr');
        $other = Users::add('iki@example.com', 'gizli-sifre', '', 'tr');
        $this->send($teacher, 'badges/save', self::DAY)->assertJsonPath('status', true)
            ->assertJsonPath('data.day.awards.1.badge', 'c-k3x9');
        $this->send($teacher, 'badges/save', ['date' => '2026-12-08'] + self::DAY)->assertJsonPath('status', true);
        $this->send($teacher, 'badges/save', ['class_id' => 'b2'] + self::DAY)->assertJsonPath('status', true);

        $this->send($teacher, 'badges/list')->assertJsonCount(3, 'data.days');
        $this->send($other, 'badges/list')->assertJsonCount(0, 'data.days');
        $this->assertStringNotContainsString('Deneme', DB::table('badge_days')->value('awards'));

        // A day without badges goes; emptying a class leaves the others.
        $this->send($teacher, 'badges/save', ['awards' => []] + self::DAY)->assertJsonPath('status', true);
        $this->send($teacher, 'badges/list')->assertJsonCount(2, 'data.days');
        $this->send($teacher, 'badges/delete', ['class_id' => 'a1'])->assertJsonPath('status', true);
        $this->send($teacher, 'badges/list')->assertJsonCount(1, 'data.days')->assertJsonPath('data.days.0.class_id', 'b2');

        $this->send($teacher, 'badges/save', ['awards' => [['name' => 'x', 'badge' => 'help', 'count' => 0]]] + self::DAY)->assertJsonPath('status', false);
        $this->send($teacher, 'badges/save', ['awards' => [['name' => 'x', 'badge' => 'Bad Id', 'count' => 1]]] + self::DAY)->assertJsonPath('status', false);
        $this->send(null, 'badges/list')->assertJsonPath('status', false);
    }

    public function test_a_board_whose_code_a_teacher_entered_saves_to_that_teacher(): void
    {
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', '', 'tr');
        $board = ['device_id' => str_repeat('a', 32), 'secret' => str_repeat('a', 64)];
        $phone = ['device_id' => str_repeat('b', 32), 'secret' => str_repeat('b', 64)];
        $code = $this->send(null, 'pair/create', $board)->json('data.room.code');
        $this->send(null, 'pair/badges', $board + ['action' => 'save'] + self::DAY)->assertJsonPath('status', false);
        $this->send($teacher, 'pair/join', $phone + ['code' => $code])->assertJsonPath('status', true);

        $this->send(null, 'pair/badges', $board + ['action' => 'save'] + self::DAY)->assertJsonPath('status', true);
        $this->send(null, 'pair/badges', $board + ['action' => 'list', 'class_id' => 'a1'])->assertJsonCount(1, 'data.days');
        $this->send($teacher, 'badges/list')->assertJsonCount(1, 'data.days');
    }
}
