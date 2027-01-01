<?php

use App\Code\Tools\ResultClass;
use App\Http\Middleware\Project\ProjectAdmin;
use App\Http\Middleware\Project\ProjectApiKey;
use App\Http\Middleware\Project\ProjectAuth;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
        using: function () {
            Route::middleware('api')->prefix('api')->group(function () {
                Route::get('health', fn () => response()->json(new ResultClass(true)));

                // Tightly limited: these check passwords and send e-mail.
                Route::prefix('auth')->middleware('throttle:auth')->group(base_path('routes/api/auth.php'));
                // Google Play's notices of renewals and endings: its own secret in the address.
                Route::prefix('playhook')->middleware('throttle:120,1')->group(base_path('routes/api/playhook.php'));
                Route::prefix('subscriptionhook')->middleware('throttle:60,1')->group(base_path('routes/api/subscriptionhook.php'));

                // Device pairing: with or without an account.
                Route::prefix('pair')->middleware('throttle:pair')->group(base_path('routes/api/pair.php'));

                // What the plans cost today.
                Route::prefix('plans')->middleware('throttle:60,1')->group(base_path('routes/api/plans.php'));

                // The school package's REST API, for the school's own software: an API key, not a sign-in.
                Route::prefix('v1')->middleware(['throttle:v1', 'project.apikey'])->group(base_path('routes/api/v1.php'));

                // Live participation: students join with a code, without an account.
                Route::prefix('live')->middleware('throttle:live')->group(base_path('routes/api/live.php'));

                // The material library: anyone may look; keeping and sharing need an account.
                Route::prefix('library')->middleware('throttle:library')->group(base_path('routes/api/library.php'));

                // The contact form: no account, and only a few messages from one address.
                Route::prefix('contact')->middleware('throttle:contact')->group(base_path('routes/api/contact.php'));

                // Usage logs: with or without an account.
                Route::prefix('track')->middleware('throttle:120,1')->group(base_path('routes/api/track.php'));

                // The admin panel, apart from the app: its own sign-in and its own tokens.
                Route::prefix('adminauth')->middleware('throttle:adminauth')->group(base_path('routes/api/adminauth.php'));
                Route::prefix('admin')->middleware(['auth:sanctum', 'project.admin', 'throttle:api'])->group(base_path('routes/api/admin.php'));

                Route::middleware(['auth:sanctum', 'project.auth', 'throttle:api'])->group(function () {
                    Route::prefix('authprivate')->group(base_path('routes/api/authprivate.php'));
                    Route::prefix('profile')->group(base_path('routes/api/profile.php'));
                    Route::prefix('classes')->group(base_path('routes/api/classes.php'));
                    Route::prefix('sync')->group(base_path('routes/api/sync.php'));
                    Route::prefix('attendance')->group(base_path('routes/api/attendance.php'));
                    Route::prefix('analytics')->group(base_path('routes/api/analytics.php'));
                    Route::prefix('lessonplans')->group(base_path('routes/api/lessonplans.php'));
                    Route::prefix('aquarium')->group(base_path('routes/api/aquarium.php'));
                    Route::prefix('badges')->group(base_path('routes/api/badges.php'));
                    Route::prefix('orders')->group(base_path('routes/api/orders.php'));
                    Route::prefix('assistant')->group(base_path('routes/api/assistant.php'));
                    Route::prefix('billing')->group(base_path('routes/api/billing.php'));
                });
            });

            // The site's pages: no cookies or session are needed to serve them.
            Route::group([], base_path('routes/web.php'));
        }
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // The deploy webhook is called from outside, without a session; its secret is the check.
        $middleware->validateCsrfTokens(except: ['noktaupdate']);

        $middleware->alias([
            'project.auth' => ProjectAuth::class,
            'project.admin' => ProjectAdmin::class,
            'project.apikey' => ProjectApiKey::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // What nothing caught: the admins are told too (the log keeps the whole of it).
        $exceptions->reportable(fn (\Throwable $e) => \App\Code\Services\ProblemAlert::report($e, request()->method() . ' /' . request()->path()));

        $exceptions->shouldRenderJsonWhen(fn (Request $request) => $request->is('api/*') || $request->expectsJson());

        // A missing or ended token is answered in the same shape as everything else.
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            return $request->is('api/*') ? response()->json(new ResultClass(false, 'login_required', true)) : null;
        });
    })->create();
