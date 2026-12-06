<?php

namespace Tests\Feature;

use App\Mail\ContactAdminMail;
use App\Mail\ContactReplyMail;
use App\Models\auth\Users;
use App\Models\ContactMessages;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ContactTest extends TestCase
{
    use RefreshDatabase;

    private const FORM = ['name' => 'Ada', 'email' => 'Ada@Example.com', 'subject' => 'Hello', 'message' => "First line\n<b>second</b>"];

    private function account(string $email, bool $admin = false): array
    {
        $user = Users::add($email, 'password123', '', 'en');
        if ($admin) {
            $user->type_id = Users::TYPE_ADMIN;
            $user->save();
        }

        return [$user, $user->createToken('test')->plainTextToken];
    }

    private function as(string $token, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($token)->postJson("/api/admin/$path", $body);
    }

    public function test_a_message_is_stored_and_the_admins_are_told(): void
    {
        Mail::fake();
        $this->account('boss@example.com', true);
        $this->account('teacher@example.com');

        $this->postJson('/api/contact/send', self::FORM)->assertJson(['status' => true]);

        $this->assertDatabaseHas('contact_messages', ['email' => 'ada@example.com', 'status' => 'new']);
        Mail::assertSent(ContactAdminMail::class, 1);
        Mail::assertSent(ContactAdminMail::class, fn (ContactAdminMail $mail) => $mail->hasTo('boss@example.com') && $mail->hasReplyTo('ada@example.com'));
        $html = (new ContactAdminMail(ContactMessages::first()))->render();
        $this->assertStringContainsString('&lt;b&gt;second', $html);
        $this->assertStringNotContainsString('<b>second', $html);
    }

    public function test_bad_and_robot_messages_are_not_stored(): void
    {
        Mail::fake();
        $this->postJson('/api/contact/send', ['email' => 'x'] + self::FORM)->assertJson(['status' => false, 'message' => 'bad_email']);
        $this->postJson('/api/contact/send', ['message' => ' '] + self::FORM)->assertJson(['status' => false, 'message' => 'bad_request']);
        $this->postJson('/api/contact/send', ['website' => 'spam'] + self::FORM)->assertJson(['status' => true]);
        $this->assertSame(0, ContactMessages::count());
        Mail::assertNothingSent();
    }

    public function test_the_form_is_limited(): void
    {
        Mail::fake();
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/contact/send', self::FORM)->assertOk();
        }
        $this->postJson('/api/contact/send', self::FORM)->assertStatus(429);
    }

    public function test_an_admin_reads_answers_closes_and_deletes(): void
    {
        Mail::fake();
        [, $admin] = $this->account('boss@example.com', true);
        [, $teacher] = $this->account('teacher@example.com');
        $this->postJson('/api/contact/send', self::FORM);
        $id = ContactMessages::first()->id;

        $this->as($teacher, 'messages')->assertJsonMissingPath('data.messages');
        $this->as($admin, 'messages')->assertJsonPath('data.stats.new', 1)->assertJsonPath('data.messages.0.subject', 'Hello');
        $this->as($admin, 'messages', ['search' => 'nobody'])->assertJsonPath('data.found', 0);
        $this->as($admin, 'message', ['id' => $id])->assertJsonPath('data.message.status', 'open');
        $this->as($admin, 'message_reply', ['id' => $id, 'body' => ''])->assertJsonPath('message', 'bad_request');
        $this->as($admin, 'message_reply', ['id' => $id, 'body' => 'Thanks!'])
            ->assertJsonPath('data.message.status', 'answered')->assertJsonPath('data.message.replies.0.by', 'boss@example.com');
        Mail::assertSent(ContactReplyMail::class, fn (ContactReplyMail $mail) => $mail->hasTo('ada@example.com'));
        $this->assertStringContainsString('Thanks!', (new ContactReplyMail(ContactMessages::find($id), 'Thanks!', 'boss@example.com'))->render());
        $this->as($admin, 'message_status', ['id' => $id, 'status' => 'closed'])->assertJsonPath('data.message.status', 'closed');
        $this->as($admin, 'message_delete', ['id' => $id])->assertJson(['status' => true]);
        $this->assertSame(0, ContactMessages::count());
        $this->assertDatabaseCount('contact_replies', 0);
    }

    public function test_a_failed_reply_is_not_recorded(): void
    {
        [, $admin] = $this->account('boss@example.com', true);
        $contact = ContactMessages::create(['name' => 'Ada', 'email' => 'ada@example.com', 'subject' => 's', 'message' => 'm', 'status' => 'open', 'create_date' => now()]);
        Mail::shouldReceive('to')->andThrow(new \RuntimeException('smtp down'));

        $this->as($admin, 'message_reply', ['id' => $contact->id, 'body' => 'Thanks'])->assertJsonPath('message', 'mail_failed');
        $this->assertDatabaseCount('contact_replies', 0);
        $this->assertSame('open', $contact->fresh()->status);
    }

    public function test_admins_can_be_listed(): void
    {
        [, $admin] = $this->account('boss@example.com', true);
        $this->account('teacher@example.com');

        $this->as($admin, 'users', ['plan' => 'admin'])->assertJsonPath('data.found', 1)->assertJsonPath('data.stats.admins', 1);
    }
}
