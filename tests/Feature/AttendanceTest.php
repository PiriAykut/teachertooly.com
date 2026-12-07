<?php

namespace Tests\Feature;

use App\Models\auth\Users;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AttendanceTest extends TestCase
{
    private const DAY = ['class_id' => 'a1', 'class_name' => '5-A', 'date' => '2026-12-07', 'marks' => [['name' => '12 Deneme Bir', 'mark' => 'p'], ['name' => 'Deneme İki', 'mark' => 'a']]];

    private function as(Users $user, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();
        (fn () => $this->terminatingCallbacks = [])->call($this->app);

        return $this->withToken($user->createToken('test')->plainTextToken)->postJson("/api/$path", $body);
    }

    public function test_a_day_is_saved_replaced_listed_and_deleted(): void
    {
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', '', 'tr');
        $this->as($teacher, 'attendance/save', self::DAY)->assertJsonPath('status', true);
        $this->as($teacher, 'attendance/save', ['marks' => [['name' => 'Deneme İki', 'mark' => 'l']]] + self::DAY)->assertJsonPath('status', true);

        $this->as($teacher, 'attendance/list')
            ->assertJsonCount(1, 'data.days')
            ->assertJsonPath('data.days.0.date', '2026-12-07')
            ->assertJsonPath('data.days.0.class_name', '5-A')
            ->assertJsonPath('data.days.0.marks.0.mark', 'l');
        $this->assertStringNotContainsString('Deneme', DB::table('attendance_days')->value('marks'));

        $this->as($teacher, 'attendance/delete', ['class_id' => 'a1', 'date' => '2026-12-07'])->assertJsonPath('status', true);
        $this->as($teacher, 'attendance/list')->assertJsonCount(0, 'data.days');
    }

    private function pair(?Users $user, array $device, string $action, array $body = [])
    {
        $this->app['auth']->forgetGuards();
        (fn () => $this->terminatingCallbacks = [])->call($this->app);
        $request = $user ? $this->withToken($user->createToken('test')->plainTextToken) : $this->withoutToken();

        return $request->postJson("/api/pair/$action", $device + $body);
    }

    private function device(string $letter): array
    {
        return ['device_id' => str_repeat($letter, 32), 'secret' => str_repeat($letter, 64)];
    }

    public function test_a_board_a_teacher_connected_saves_to_that_teacher(): void
    {
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', 'Deneme Öğretmen', 'tr');
        $board = $this->device('a');
        $phone = $this->device('b');
        $day = ['action' => 'save'] + self::DAY;

        $code = $this->pair(null, $board, 'create')->json('data.room.code');
        $this->pair(null, $board, 'attendance', $day)->assertJsonPath('status', false);

        $this->pair($teacher, $phone, 'join', ['code' => $code, 'manage' => true])->assertJsonPath('status', true);
        $this->pair(null, $board, 'attendance', $day)->assertJsonPath('status', true);
        $this->pair(null, $board, 'attendance', ['action' => 'list', 'class_id' => 'a1'])
            ->assertJsonPath('data.account', 'Deneme Öğretmen')->assertJsonCount(1, 'data.days');
        $this->as($teacher, 'attendance/list')->assertJsonCount(1, 'data.days');

        $this->pair($teacher, $phone, 'release');
        $this->pair(null, $board, 'attendance', ['date' => '2026-12-08'] + $day)->assertJsonPath('status', false);
        $this->as($teacher, 'attendance/list')->assertJsonCount(1, 'data.days');
    }

    public function test_a_board_whose_code_a_teacher_entered_saves_to_that_teacher(): void
    {
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', '', 'tr');
        $board = $this->device('a');
        $code = $this->pair(null, $board, 'create')->json('data.room.code');
        $this->pair($teacher, $this->device('b'), 'join', ['code' => $code])->assertJsonPath('status', true);

        $this->pair(null, $board, 'attendance', ['action' => 'save'] + self::DAY)->assertJsonPath('status', true);
        $this->as($teacher, 'attendance/list')->assertJsonCount(1, 'data.days');
        // Someone who is not in the pairing gets nothing.
        $this->pair(null, $this->device('c'), 'attendance', ['action' => 'list'])->assertJsonPath('data.account', null);
    }

    public function test_each_teacher_sees_only_their_own_and_bad_days_are_refused(): void
    {
        $first = Users::add('bir@example.com', 'gizli-sifre', '', 'tr');
        $second = Users::add('iki@example.com', 'gizli-sifre', '', 'tr');
        $this->as($first, 'attendance/save', self::DAY)->assertJsonPath('status', true);

        $this->as($second, 'attendance/list')->assertJsonCount(0, 'data.days');
        $this->as($second, 'attendance/delete', ['class_id' => 'a1', 'date' => '2026-12-07']);
        $this->as($first, 'attendance/list')->assertJsonCount(1, 'data.days');

        $this->as($first, 'attendance/save', ['date' => '07.12.2026'] + self::DAY)->assertJsonPath('status', false);
        $this->as($first, 'attendance/save', ['marks' => [['name' => 'x', 'mark' => 'z']]] + self::DAY)->assertJsonPath('status', false);

        $this->app['auth']->forgetGuards();
        $this->withoutToken()->postJson('/api/attendance/list')->assertJsonPath('status', false);
    }
}
