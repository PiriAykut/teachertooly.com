<?php

namespace App\Code\Services;

use App\Models\auth\Users;
use App\Models\PairDevices;
use App\Models\PairRooms;
use Laravel\Sanctum\PersonalAccessToken;

// A sign-in is a token. It remembers where it is used and by which device, and ending it
// also takes that device out of the account's pairing.
class Sessions
{
    // Where the session is used from now.
    public static function note(?object $token, ?string $device = null): void
    {
        if (!$token instanceof PersonalAccessToken) {
            return;
        }
        $token->forceFill(array_filter([
            'ip' => request()->ip(),
            'user_agent' => mb_substr((string) request()->userAgent(), 0, 300),
            'device_key' => $device,
        ]));
        if (!$token->isDirty()) {
            return;
        }
        $fresh = $device && $token->isDirty('device_key');
        $token->save();
        if (!$fresh) {
            return;
        }
        // A device holds one sign-in: an earlier one of it is of no use any more.
        PersonalAccessToken::where('tokenable_type', $token->tokenable_type)->where('tokenable_id', $token->tokenable_id)
            ->where('device_key', $device)->where('id', '!=', $token->id)->delete();
        // Signing in again brings back a device that was taken out of the account's pairing.
        PairDevices::where('device_key', $device)->where('status', 0)
            ->whereIn('room_id', PairRooms::where('user_id', $token->tokenable_id)->select('id'))->delete();
    }

    // Every other sign-in to the app; the panel's own are not touched.
    public static function endOthers(Users $user, int $keep): void
    {
        $user->tokens()->where('id', '!=', $keep)->where('name', '!=', 'admin-panel')->get()->each(fn ($token) => self::end($token));
    }

    // Without Pro only the last sign-in counts (Pro ran out, or the plan was switched on, while
    // several devices were signed in). Ends this one when a newer one exists.
    public static function superseded(Users $user, ?object $token): bool
    {
        if (!$token instanceof PersonalAccessToken || Plan::full($user)
            || !$user->tokens()->where('id', '>', $token->id)->where('name', '!=', 'admin-panel')->exists()) {
            return false;
        }
        self::end($token);

        return true;
    }

    public static function end(PersonalAccessToken $token): void
    {
        $user = (int) $token->tokenable_id;
        $key = $token->device_key;
        $token->delete();
        if ($key) {
            self::unpair($key, $user);
        }
    }

    private static function unpair(string $key, int $user): void
    {
        // What it had joined; a board someone else manages stays with them.
        PairDevices::where('device_key', $key)->where('is_owner', false)
            ->where(fn ($q) => $q->where('via', '!=', 'managed')->orWhere('manager_id', $user))->delete();
        $home = PairDevices::with('room')->where('device_key', $key)->where('is_owner', true)->where('status', 1)->first();
        if (!$home) {
            return;
        }
        // And what had joined it. Its own code stays; the account lets go of the room.
        $home->room->devices()->where('is_owner', false)->delete();
        if ($home->room->user_id === $user) {
            $home->room->update(['user_id' => null]);
        }
    }
}
