<?php

namespace App\Code\Services;

// Times are stored in UTC. A "day" is the day of the person looking, whose zone the
// browser sends in the X-Timezone header.
class ClientTime
{
    public static function valid(?string $zone): ?string
    {
        return $zone && in_array($zone, timezone_identifiers_list(\DateTimeZone::ALL_WITH_BC), true) ? $zone : null;
    }

    public static function zone(): string
    {
        return self::valid(request()->header('X-Timezone')) ?? 'UTC';
    }
}
