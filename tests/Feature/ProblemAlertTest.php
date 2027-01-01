<?php

namespace Tests\Feature;

use App\Code\Services\ProblemAlert;
use App\Code\Tools\General;
use App\Mail\ProblemMail;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ProblemAlertTest extends TestCase
{
    // Admins that an interrupted browser test left in the test tables are not to be counted.
    protected function setUp(): void
    {
        parent::setUp();
        Users::where('type_id', Users::TYPE_ADMIN)->update(['type_id' => Users::TYPE_TEACHER]);
    }

    private function admin(string $email): void
    {
        $user = Users::add($email, 'password123', '', 'en');
        $user->type_id = Users::TYPE_ADMIN;
        $user->save();
    }

    public function test_a_server_problem_is_mailed_to_the_admins_once_in_a_while(): void
    {
        Mail::fake();
        $this->admin('boss@example.com');
        $this->admin('second@example.com');

        General::error_message(new \RuntimeException('boom (SQL: select * from users where email = secret@example.com)'), 'X->y');
        General::error_message(new \RuntimeException('boom (SQL: select * from users where email = secret@example.com)'), 'X->y');

        Mail::assertSent(ProblemMail::class, 2);
        Mail::assertSent(ProblemMail::class, fn (ProblemMail $mail) => $mail->hasTo('boss@example.com') && $mail->text === 'boom');

        // A different problem is a new mail.
        General::error_message(new \RuntimeException('other'), 'X->z');
        Mail::assertSent(ProblemMail::class, 4);
    }

    public function test_the_mails_in_an_hour_are_limited(): void
    {
        Mail::fake();
        config(['project.alert_per_hour' => 2]);
        $this->admin('boss@example.com');

        foreach (['a', 'b', 'c', 'd'] as $name) {
            ProblemAlert::report($name, "where-$name");
        }
        Mail::assertSent(ProblemMail::class, 2);
    }

    public function test_the_addresses_in_the_settings_get_it_too_and_a_failing_mail_changes_nothing(): void
    {
        Mail::fake();
        config(['project.alert_emails' => 'ops@example.com, ']);
        ProblemAlert::report('down', 'database');
        Mail::assertSent(ProblemMail::class, fn (ProblemMail $mail) => $mail->hasTo('ops@example.com'));

        Mail::shouldReceive('to')->andThrow(new \RuntimeException('smtp down'));
        ProblemAlert::report('down again', 'database');
        $this->assertTrue(true);
    }

    public function test_an_uncaught_error_is_mailed_and_the_answer_is_still_given(): void
    {
        Mail::fake();
        $this->admin('boss@example.com');
        \Illuminate\Support\Facades\Route::get('/api/boom-test', fn () => throw new \LogicException('uncaught'));

        $this->getJson('/api/boom-test')->assertStatus(500);
        Mail::assertSent(ProblemMail::class, fn (ProblemMail $mail) => $mail->hasTo('boss@example.com') && $mail->kind === \LogicException::class);
    }
}
