<?php

namespace Tests\Feature;

use App\Code\Services\OrderService;
use App\Models\ApiKeys;
use App\Models\AttendanceDays;
use App\Models\auth\Users;
use App\Models\BadgeDays;
use App\Models\Orders;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class SchoolApiTest extends TestCase
{
    private function teacher(string $email): Users
    {
        return Users::add($email, 'gizli-sifre', '', 'tr');
    }

    // A running school package of the owner, with these teachers in it.
    private function package(Users $owner, array $emails): Orders
    {
        Mail::fake();
        $order = OrderService::givePackage($owner, 5, now()->addYear(), 'test', $owner->id);
        OrderService::members($order, array_merge([$owner->email], $emails), 'tr');

        return $order->fresh();
    }

    // A call from the signed-in app.
    private function signedIn(Users $user, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($user->createToken('test')->plainTextToken)->postJson("/api/$path", $body);
    }

    private function call_(string $key, string $method, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($key)->json($method, "/api/v1/$path", $body);
    }

    public function test_only_a_school_packages_buyer_gets_a_key(): void
    {
        $owner = $this->teacher('okul@example.com');
        $other = $this->teacher('tek@example.com');

        $this->signedIn($other, 'orders/key_add', ['name' => 'x'])->assertJsonPath('message', 'no_package');

        $this->package($owner, ['ogretmen@example.com']);
        $answer = $this->signedIn($owner, 'orders/key_add', ['name' => 'Okul yazılımı'])->assertJsonPath('status', true);
        $key = $answer->json('data.key');
        $this->assertStringStartsWith('ttk_', $key);
        // The key itself is never stored or sent again.
        $this->assertDatabaseHas('api_keys', ['key_hash' => ApiKeys::hash($key)]);
        $this->signedIn($owner, 'orders/keys')->assertJsonMissingPath('data.key')->assertJsonMissingPath('data.keys.0.key_hash')
            ->assertJsonPath('data.keys.0.name', 'Okul yazılımı')->assertJsonPath('data.package', true);

        // Somebody else cannot delete it.
        $id = $answer->json('data.keys.0.id');
        $this->signedIn($other, 'orders/key_delete', ['id' => $id])->assertJsonPath('message', 'not_found');
        $this->call_($key, 'GET', 'teachers')->assertOk();
        $this->signedIn($owner, 'orders/key_delete', ['id' => $id])->assertJsonPath('status', true);
        $this->call_($key, 'GET', 'teachers')->assertStatus(401);
    }

    public function test_a_key_stops_with_the_package_and_a_sign_in_is_no_key(): void
    {
        $owner = $this->teacher('okul@example.com');
        $order = $this->package($owner, []);
        [, $key] = ApiKeys::make($owner->id, 'x');

        $this->call_('ttk_yanlis', 'GET', 'teachers')->assertStatus(401)->assertJsonPath('message', 'invalid_key');
        $this->call_($owner->createToken('test')->plainTextToken, 'GET', 'teachers')->assertStatus(401);
        $this->call_($key, 'GET', 'teachers')->assertOk();

        $order->update(['end_date' => now()->subDay()]);
        $this->call_($key, 'GET', 'teachers')->assertStatus(403)->assertJsonPath('message', 'package_inactive');
    }

    public function test_classes_and_students_are_read_and_written(): void
    {
        $teacher = $this->teacher('ogretmen@example.com');
        $outsider = $this->teacher('yabanci@example.com');
        $owner = $this->teacher('okul@example.com');
        $this->package($owner, [$teacher->email]);
        [, $key] = ApiKeys::make($owner->id, 'x');
        $path = "teachers/{$teacher->id}/classes/5a";

        $this->call_($key, 'GET', 'teachers')->assertJsonCount(2, 'data.teachers')->assertJsonMissing(['email' => $outsider->email]);
        $this->call_($key, 'GET', $path)->assertStatus(404);
        $this->call_($key, 'PUT', "$path/students", ['students' => []])->assertStatus(404);

        $this->call_($key, 'PUT', $path, ['name' => '5-A', 'students' => [['number' => '12', 'name' => 'Ada Yılmaz'], 'Can Demir']])
            ->assertStatus(201)->assertJsonPath('data.class.student_count', 2);
        $this->call_($key, 'GET', "$path/students")
            ->assertJsonPath('data.students', [['number' => '12', 'name' => 'Ada Yılmaz'], ['number' => null, 'name' => 'Can Demir']]);
        // A new name alone keeps the students.
        $this->call_($key, 'PUT', $path, ['name' => '5-B'])->assertOk()->assertJsonPath('data.class.student_count', 2);
        $this->call_($key, 'PUT', "$path/students", ['students' => [['name' => 'Ece']]])->assertOk()->assertJsonPath('data.class.name', '5-B');
        $this->call_($key, 'GET', 'classes')->assertJsonPath('data.classes.0.student_count', 1);
        // The teacher's own app sees it.
        $this->signedIn($teacher, 'classes/list')->assertJsonPath('data.classes.0.names', 'Ece')->assertJsonPath('data.version', 3);

        $this->call_($key, 'PUT', "$path/students", ['students' => [['name' => '']]])->assertStatus(422);
        $this->call_($key, 'PUT', "$path/students", ['students' => [['name' => 'A', 'number' => 'x1']]])->assertStatus(422);
        $this->call_($key, 'PUT', "$path/students")->assertStatus(422);
        $this->call_($key, 'PUT', "teachers/{$outsider->id}/classes/5a", ['name' => 'x'])->assertStatus(404);
        $this->assertSame(0, $outsider->classrooms()->count());
        $this->call_($key, 'GET', "classes?teacher_id={$outsider->id}")->assertStatus(404);
    }

    public function test_attendance_and_analytics(): void
    {
        $teacher = $this->teacher('ogretmen@example.com');
        $outsider = $this->teacher('yabanci@example.com');
        $owner = $this->teacher('okul@example.com');
        $this->package($owner, [$teacher->email]);
        [, $key] = ApiKeys::make($owner->id, 'x');
        $this->call_($key, 'PUT', "teachers/{$teacher->id}/classes/5a", ['name' => '5-A', 'students' => ['12 Ada', 'Can']])->assertStatus(201);
        foreach ([$teacher, $outsider] as $user) {
            AttendanceDays::create(['user_id' => $user->id, 'class_uid' => '5a', 'class_name' => '5-A', 'day' => now()->toDateString(),
                'marks' => [['name' => '12 Ada', 'mark' => 'p'], ['name' => 'Can', 'mark' => 'a']], 'saved_date' => now()]);
        }
        AttendanceDays::create(['user_id' => $teacher->id, 'class_uid' => '5a', 'class_name' => '5-A', 'day' => now()->subDay()->toDateString(),
            'marks' => [['name' => '12 Ada', 'mark' => 'l'], ['name' => 'Can', 'mark' => 'p']], 'saved_date' => now()]);
        BadgeDays::create(['user_id' => $teacher->id, 'class_uid' => '5a', 'class_name' => '5-A', 'day' => now()->toDateString(),
            'awards' => [['name' => 'Can', 'badge' => 'help', 'count' => 3]], 'saved_date' => now()]);

        // The outsider's day is not there.
        $this->call_($key, 'GET', 'attendance')->assertOk()->assertJsonPath('data.total', 2)
            ->assertJsonPath('data.attendance.0.date', now()->toDateString())
            ->assertJsonPath('data.attendance.0.records.0', ['number' => '12', 'name' => 'Ada', 'status' => 'present']);
        $this->call_($key, 'GET', 'attendance?per_page=1&page=2')->assertJsonPath('data.pages', 2)->assertJsonCount(1, 'data.attendance');
        $this->call_($key, 'GET', 'attendance?from=2020-01-01&to=2026-01-01')->assertStatus(422);
        $this->call_($key, 'GET', 'attendance?class_id=5a')->assertStatus(422);

        $this->call_($key, 'GET', 'analytics')->assertOk()
            ->assertJsonPath('data.totals', ['teachers' => 2, 'classes' => 1, 'students' => 2])
            ->assertJsonPath('data.attendance', ['days' => 2, 'present' => 2, 'absent' => 1, 'late' => 1, 'rate' => 0.75])
            ->assertJsonPath('data.badges', 3)
            ->assertJsonCount(2, 'data.daily')
            ->assertJsonMissingPath('data.students');
        $this->call_($key, 'GET', "analytics?teacher_id={$teacher->id}&class_id=5a")->assertOk()
            ->assertJsonPath('data.students.0.name', 'Ada')->assertJsonPath('data.students.0.rate', 1)
            ->assertJsonPath('data.students.1.badges', 3)->assertJsonPath('data.students.1.rate', 0.5);
    }

    public function test_the_documentation_is_there_and_linked(): void
    {
        $this->get('/api-docs')->assertOk()->assertSee('/api/v1/teachers');
        $this->get('/api-docs?lang=tr')->assertOk()->assertSee('API anahtarı');
        $this->get('/')->assertOk()->assertSee('href="/api-docs"', false);
        $this->get('/tools')->assertOk()->assertSee('href="/api-docs"', false);
    }
}
