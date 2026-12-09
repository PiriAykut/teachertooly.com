<?php

namespace App\Code\Services;

use App\Code\Tools\General;
use App\Mail\NewUserAdminMail;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Mail;

// Tells the admins that a new account was made.
class NewUserNotice
{
    // $how: form, google or admin. Sent after the answer has gone, so a slow or failing mail
    // server never gets in the way of signing up.
    public static function send(Users $user, string $how): void
    {
        self::record($user, $how);
        $id = $user->id;
        dispatch(fn () => self::tellAdmins($id, $how))->afterResponse();
    }

    // Where the account was made and from what: kept with it, for the panel's analyses and the
    // mail. An account added in the panel carries the admin's place, not its owner's.
    private static function record(Users $user, string $how): void
    {
        try {
            if ($how === 'admin') {
                $user->forceFill(['signup_platform' => 'admin'])->save();

                return;
            }
            $place = ClientOrigin::place(request()->ip(), ClientTime::valid(request()->header('X-Timezone')));
            $user->forceFill([
                'signup_platform' => ClientOrigin::platform(),
                'country_code' => $place['country_code'] ?? $user->country_code,
                'city' => $place['city'] ?? $user->city,
            ])->save();
        } catch (\Throwable $th) {
            // Never in the way of signing up (a deploy may be between the code and its migration).
            General::error_message($th, 'NewUserNotice::record');
        }
    }

    // One mail each, so the admins don't see each other's addresses.
    public static function tellAdmins(int $id, string $how): void
    {
        $user = Users::find($id);
        if (!$user) {
            return;
        }
        $admins = Users::where('type_id', Users::TYPE_ADMIN)->where('status', Users::STATUS_ACTIVE)->where('id', '!=', $id)->get();
        foreach ($admins as $admin) {
            try {
                Mail::to($admin->email)->send(new NewUserAdminMail($user, $how, $admin));
            } catch (\Throwable $th) {
                General::error_message($th, 'NewUserNotice::tellAdmins');
            }
        }
    }
}
