<?php

namespace App\Code\Services;

use App\Code\Tools\Settings;
use App\Models\auth\Users;
use Illuminate\Support\Carbon;

// Whether the paid plan is enforced (the panel's switch), and what that means for a teacher.
// Switched off, which is how it starts, everyone has everything. The packages can also be closed,
// for good or until a day: then nothing is sold, no price is shown and everyone has everything.
class Plan
{
    public const TRIAL_DAYS = 15;

    private const CLOSED = 'plans_closed';

    public static function active(): bool
    {
        return self::enforced() && !self::closed();
    }

    // The switch itself, which waits while the packages are closed.
    public static function enforced(): bool
    {
        return Settings::get('pro_active') === '1';
    }

    // {until: last closed day or null, ends: the moment it is over (UTC), show_date}, or null while
    // the packages are on sale. A closing whose last day has passed is over by itself.
    public static function closing(): ?array
    {
        $closing = json_decode((string) Settings::get(self::CLOSED), true);
        if (!is_array($closing) || ($closing['ends'] !== null && Carbon::parse($closing['ends'], 'UTC')->isPast())) {
            return null;
        }

        return $closing;
    }

    public static function closed(): bool
    {
        return self::closing() !== null;
    }

    // What visitors are told: null while the packages are on sale; the day only when the admin
    // wants it on the site.
    public static function notice(): ?array
    {
        $closing = self::closing();

        return $closing ? ['until' => $closing['show_date'] ? $closing['until'] : null] : null;
    }

    // $until is the last closed day, in the admin's own time zone; null closes without an end.
    public static function close(?string $until, bool $showDate): void
    {
        $ends = $until ? Carbon::parse($until, ClientTime::zone())->endOfDay()->utc()->format('Y-m-d H:i:s') : null;
        Settings::set(self::CLOSED, json_encode(['until' => $until, 'ends' => $ends, 'show_date' => $until !== null && $showDate]));
    }

    public static function open(): void
    {
        Settings::set(self::CLOSED, '');
    }

    // Saving, pairing and several devices: for Pro, a trial or a school package.
    public static function full(?Users $user): bool
    {
        return !self::active() || (bool) $user?->isPro();
    }

    // A new account tries Pro first.
    public static function trial(Users $user): void
    {
        if (self::active() && !$user->isPro()) {
            $user->grant('trial', now()->addDays(self::TRIAL_DAYS));
        }
    }
}
