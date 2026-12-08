<?php

namespace Tests\Feature;

use App\Models\auth\Users;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AquariumTest extends TestCase
{
    private const DAY = ['class_id' => 'a1', 'class_name' => '5-A', 'date' => '2026-12-07', 'foods' => [['name' => '12 Deneme Bir', 'food' => 2]]];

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
        $this->send($teacher, 'aquarium/save', self::DAY)->assertJsonPath('status', true);
        $this->send($teacher, 'aquarium/save', ['date' => '2026-12-08'] + self::DAY)->assertJsonPath('status', true);
        $this->send($teacher, 'aquarium/save', ['class_id' => 'b2'] + self::DAY)->assertJsonPath('status', true);

        $this->send($teacher, 'aquarium/list')->assertJsonCount(3, 'data.days');
        $this->send($other, 'aquarium/list')->assertJsonCount(0, 'data.days');
        $this->assertStringNotContainsString('Deneme', DB::table('aquarium_days')->value('foods'));

        // A day without food goes; emptying a class leaves the others.
        $this->send($teacher, 'aquarium/save', ['foods' => []] + self::DAY)->assertJsonPath('status', true);
        $this->send($teacher, 'aquarium/list')->assertJsonCount(2, 'data.days');
        $this->send($teacher, 'aquarium/delete', ['class_id' => 'a1'])->assertJsonPath('status', true);
        $this->send($teacher, 'aquarium/list')->assertJsonCount(1, 'data.days')->assertJsonPath('data.days.0.class_id', 'b2');

        $this->send($teacher, 'aquarium/save', ['foods' => [['name' => 'x', 'food' => 0]]] + self::DAY)->assertJsonPath('status', false);
        $this->send(null, 'aquarium/list')->assertJsonPath('status', false);
    }

    public function test_a_board_whose_code_a_teacher_entered_saves_to_that_teacher(): void
    {
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', '', 'tr');
        $board = ['device_id' => str_repeat('a', 32), 'secret' => str_repeat('a', 64)];
        $phone = ['device_id' => str_repeat('b', 32), 'secret' => str_repeat('b', 64)];
        $code = $this->send(null, 'pair/create', $board)->json('data.room.code');
        $this->send(null, 'pair/aquarium', $board + ['action' => 'save'] + self::DAY)->assertJsonPath('status', false);
        $this->send($teacher, 'pair/join', $phone + ['code' => $code])->assertJsonPath('status', true);

        $this->send(null, 'pair/aquarium', $board + ['action' => 'save'] + self::DAY)->assertJsonPath('status', true);
        $this->send(null, 'pair/aquarium', $board + ['action' => 'list', 'class_id' => 'a1'])->assertJsonCount(1, 'data.days');
        $this->send($teacher, 'aquarium/list')->assertJsonCount(1, 'data.days');
    }
}
