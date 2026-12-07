<?php

use Illuminate\Support\Facades\Schedule;

// Console commands live in app/Console/Commands (ftt:plan, ftt:admin, ftt:mail-test, ftt:prune-logs).
Schedule::command('ftt:prune-logs')->daily();
Schedule::call(function () {
    \App\Models\PairRooms::where('update_date', '<', now()->subDays(90))
        ->whereDoesntHave('devices', fn ($q) => $q->where('last_seen_date', '>', now()->subDays(90)))->get()->each->delete();
    \App\Models\PairRooms::sweepFiles();
})->daily();
