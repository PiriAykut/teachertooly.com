<?php

namespace App\Code\Services;

use App\Code\Tools\Settings;
use App\Models\auth\Users;

// Whether the paid plan is enforced (the panel's switch), and what that means for a teacher.
// Switched off, which is how it starts, everyone has everything.
class Plan
{
    public const TRIAL_DAYS = 15;

    public static function active(): bool
    {
        return Settings::get('pro_active') === '1';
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
