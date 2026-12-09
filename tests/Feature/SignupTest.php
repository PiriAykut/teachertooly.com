<?php

namespace Tests\Feature;

use App\Mail\NewUserAdminMail;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

// Where an account was made, in the admins' mail and in the panel's analyses.
class SignupTest extends TestCase
{
    private function register(string $email, array $headers = [])
    {
        $this->app['auth']->forgetGuards();

        return $this->withHeaders($headers)->postJson('/api/auth/register', ['email' => $email, 'password' => 'gizli-sifre', 'name' => 'Yeni', 'locale' => 'tr'])->assertJsonPath('status', true);
    }

    public function test_the_platform_and_place_are_kept_and_told(): void
    {
        Mail::fake();
        $admin = Users::add('admin@example.com', 'gizli-sifre', '', 'tr');
        $admin->forceFill(['type_id' => Users::TYPE_ADMIN])->save();

        $this->register('web@example.com', ['X-Timezone' => 'Europe/Istanbul']);
        $this->register('android@example.com', ['User-Agent' => 'TeacherTooly (Android 15)', 'X-Timezone' => 'Europe/Berlin']);
        $this->register('ios@example.com', ['User-Agent' => 'TeacherTooly (iPhone 18)']);

        $web = Users::where('email', 'web@example.com')->first();
        $this->assertSame(['web', 'TR'], [$web->signup_platform, $web->country_code]);
        $this->assertSame('android', Users::where('email', 'android@example.com')->first()->signup_platform);
        $this->assertSame('ios', Users::where('email', 'ios@example.com')->first()->signup_platform);

        $html = (new NewUserAdminMail(Users::where('email', 'android@example.com')->first(), 'form', $admin))->render();
        $this->assertStringContainsString('Mobil - Android', $html);
        $this->assertStringContainsString('DE', $html);

        // The panel counts them by day, month and year, and by country.
        $token = $admin->createToken('admin-panel', [Users::PANEL])->plainTextToken;
        foreach (['day', 'month', 'year'] as $unit) {
            $this->app['auth']->forgetGuards();
            $answer = $this->withToken($token)->postJson('/api/admin/members', ['unit' => $unit])->assertJsonPath('status', true)
                ->assertJsonPath('data.series.0.total', 4)->assertJsonPath('data.series.0.web', 1)->assertJsonPath('data.series.0.android', 1);
            $this->assertCount(1, $answer->json('data.series'));
        }
        $this->assertSame(['DE', 'TR'], collect($answer->json('data.countries'))->pluck('country_code')->sort()->values()->all());
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->postJson('/api/admin/members', ['unit' => 'week'])->assertJsonPath('message', 'bad_request');
    }
}
