<?php

namespace Tests\Feature;

use App\Models\auth\Users;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoogleLoginTest extends TestCase
{
    private function token(array $over = []): array
    {
        return $over + ['aud' => 'client-123', 'iss' => 'https://accounts.google.com', 'exp' => (string) (time() + 600), 'email' => 'New.Teacher@Example.com', 'email_verified' => 'true', 'name' => 'New Teacher'];
    }

    private function google(array $info, int $status = 200)
    {
        config(['project.google_client_id' => 'client-123']);
        Http::fake(['oauth2.googleapis.com/*' => Http::response($info, $status)]);

        return $this->postJson('/api/auth/google', ['credential' => 'jwt', 'locale' => 'tr']);
    }

    public function test_a_new_account_is_made_and_signed_in(): void
    {
        $this->google($this->token())->assertJson(['status' => true])->assertJsonPath('data.user.email', 'new.teacher@example.com');
        $this->assertSame('New Teacher', Users::where('email', 'new.teacher@example.com')->first()->name);
        $this->assertNotEmpty($this->postJson('/api/auth/google', ['credential' => 'jwt'])->json('data.token'));
        $this->assertSame(1, Users::where('email', 'new.teacher@example.com')->count());
    }

    public function test_an_existing_account_signs_in(): void
    {
        $user = Users::add('ayse@example.com', 'password123', 'Ayse', 'en');
        $this->google($this->token(['email' => 'ayse@example.com']))->assertJsonPath('data.user.id', $user->id);
        $this->assertSame(1, Users::where('email', 'ayse@example.com')->count());
    }

    public function test_wrong_tokens_are_refused(): void
    {
        $this->google($this->token(['aud' => 'someone-elses']))->assertJson(['status' => false, 'message' => 'google_failed']);
        $this->google($this->token(['email_verified' => 'false']))->assertJson(['status' => false, 'message' => 'google_failed']);
        $this->google($this->token(['exp' => (string) (time() - 5)]))->assertJson(['status' => false, 'message' => 'google_failed']);
        $this->google($this->token(['iss' => 'https://evil.example']))->assertJson(['status' => false, 'message' => 'google_failed']);
        $this->google(['error' => 'invalid_token'], 400)->assertJson(['status' => false, 'message' => 'google_failed']);
        $this->assertSame(0, Users::count());
    }

    public function test_it_is_closed_without_a_client_id(): void
    {
        config(['project.google_client_id' => null]);
        $this->postJson('/api/auth/google', ['credential' => 'jwt'])->assertJson(['status' => false, 'message' => 'bad_request']);
    }

    public function test_a_stopped_account_cannot_sign_in(): void
    {
        $user = Users::add('ayse@example.com', 'password123', 'Ayse', 'en');
        $user->status = Users::STATUS_PASSIVE;
        $user->save();
        $this->google($this->token(['email' => 'ayse@example.com']))->assertJson(['status' => false, 'message' => 'google_failed']);
    }

    public function test_the_app_reads_the_client_id_and_teachers_do_not_share_a_limit(): void
    {
        config(['project.google_client_id' => 'client-123']);
        $this->postJson('/api/auth/google_client')->assertJsonPath('data.client_id', 'client-123');
        // More than the ten tries one address would get.
        for ($i = 0; $i < 15; $i++) {
            $this->google($this->token(['email' => "t$i@example.com"]))->assertJson(['status' => true]);
        }
    }
}
