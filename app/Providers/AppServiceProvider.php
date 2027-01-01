<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // MySQL only. Laravel adds its own SQLite connection to the list: take it out.
        $connections = config('database.connections');
        unset($connections['sqlite']);
        config(['database.connections' => $connections]);
    }

    public function boot(): void
    {
        // There is one database, used from the developer's machine too (through a tunnel):
        // db:wipe and migrate:fresh/refresh/reset/rollback would take the live tables with them.
        DB::prohibitDestructiveCommands();

        // Behind a proxy or CDN the real client address comes from its headers. Set here, from
        // config: .env is not read again once the config is cached.
        $proxies = (string) config('project.trusted_proxies');
        TrustProxies::at($proxies === '*' ? '*' : array_map('trim', explode(',', $proxies)));

        // Signing in, registering, reset links: a handful of tries per address and per network.
        // Guessing codes is slow; a paired device in use asks a few times a second, and a classroom
        // shares one address.
        RateLimiter::for('pair', fn (Request $request) => match (true) {
            str_ends_with($request->path(), '/join') => Limit::perMinute(10)->by('join|' . $request->ip()),
            // No account is needed to upload, so one address can't fill the disk quickly.
            str_ends_with($request->path(), '/upload') => Limit::perHour(60)->by('upload|' . $request->ip()),
            default => [Limit::perMinute(600)->by('pair|' . substr((string) $request->input('device_id'), 0, 40)), Limit::perMinute(6000)->by('pairip|' . $request->ip())],
        });

        RateLimiter::for('auth', function (Request $request) {
            $email = mb_strtolower((string) $request->input('email'));

            // Reset links are fewer, so the form can't be used to flood someone's inbox.
            if ($request->is('api/auth/forgot')) {
                return [
                    Limit::perMinutes(10, 4)->by('mail-email:' . $email),
                    Limit::perMinutes(10, 20)->by('mail-ip:' . $request->ip()),
                ];
            }

            // Google sign-in sends no address: only the network is counted, never one bucket
            // that every teacher would share. A school sits behind one address.
            if ($email === '') {
                return Limit::perMinutes(10, 120)->by('noemail-ip:' . $request->ip());
            }

            return [
                Limit::perMinutes(10, 10)->by('login-email:' . $email),
                Limit::perMinutes(10, 40)->by('login-ip:' . $request->ip()),
            ];
        });

        // The admin panel's sign-in: fewer tries than the app's.
        RateLimiter::for('adminauth', fn (Request $request) => [
            Limit::perMinutes(10, 5)->by('admin-email:' . mb_strtolower((string) $request->input('email'))),
            Limit::perMinutes(10, 20)->by('admin-ip:' . $request->ip()),
        ]);

        // The contact form stores and e-mails what it gets.
        // Reading one's own messages is only counted by the minute; a school shares an address.
        RateLimiter::for('contact', fn (Request $request) => $request->is('api/contact/mine') ? Limit::perMinute(60)->by('mine|' . $request->ip()) : [
            Limit::perMinutes(10, 5)->by('contact|' . $request->ip()),
            Limit::perDay(30)->by('contactday|' . $request->ip()),
        ]);

        // The school's REST API: counted per key, and per address so keys can't be guessed in bulk.
        RateLimiter::for('v1', fn (Request $request) => [
            Limit::perMinute(120)->by('v1|' . hash('sha256', (string) $request->bearerToken())),
            Limit::perMinute(600)->by('v1ip|' . $request->ip()),
        ]);

        // Live sessions: a class shares one address, so joining is counted widely, and each
        // student and teacher's device by its own token.
        RateLimiter::for('live', fn (Request $request) => match (true) {
            (bool) preg_match('#/(join|find)$#', $request->path()) => Limit::perMinute(120)->by('livejoin|' . $request->ip()),
            str_ends_with($request->path(), '/open') => Limit::perMinutes(10, 20)->by('liveopen|' . $request->ip()),
            default => [
                Limit::perMinute(180)->by('live|' . hash('sha256', (string) $request->input('token') . '|' . (string) $request->input('device_id'))),
                Limit::perMinute(6000)->by('liveip|' . $request->ip()),
            ],
        });
        RateLimiter::for('library', fn (Request $request) => str_ends_with($request->path(), '/report')
            ? Limit::perHour(20)->by('report|' . $request->ip())
            : Limit::perMinute(90)->by('library|' . $request->ip()));

        // Everything else, per signed-in teacher.
        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)->by($request->user()?->id ?: $request->ip()));
    }
}
