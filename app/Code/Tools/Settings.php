<?php

namespace App\Code\Tools;

use Illuminate\Support\Facades\DB;

class Settings
{
    public static function get(string $name, ?string $default = null): ?string
    {
        return DB::table('settings')->where('name', $name)->value('value') ?? $default;
    }

    public static function set(string $name, string $value): void
    {
        DB::table('settings')->updateOrInsert(['name' => $name], ['value' => $value]);
    }

    // The address paired devices listen on, or null when they are to poll.
    public static function socketUrl(): ?string
    {
        return self::get('sync_method') === 'websocket' ? config('project.socket_url') : null;
    }
}
