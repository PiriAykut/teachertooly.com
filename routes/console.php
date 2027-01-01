<?php

use Illuminate\Support\Facades\Schedule;

// Console commands live in app/Console/Commands (ftt:plan, ftt:admin, ftt:mail-test, ftt:prune-logs, ftt:licenses).
// The server's cron has to run `php artisan schedule:run` every minute.
Schedule::command('ftt:prune-logs')->daily();
Schedule::command('ftt:licenses')->hourly()->withoutOverlapping();
Schedule::call(function () {
    \App\Models\PairRooms::where('update_date', '<', now()->subDays(90))
        ->whereDoesntHave('devices', fn ($q) => $q->where('last_seen_date', '>', now()->subDays(90)))->get()->each->delete();
    \App\Models\PairRooms::sweepFiles();
    \App\Models\LessonPlans::sweepFiles();
})->daily();
// Names and answers from live sessions are not kept.
Schedule::call(fn () => \App\Code\Repositories\LiveClass::sweep())->hourly();
