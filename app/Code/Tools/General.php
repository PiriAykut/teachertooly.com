<?php

namespace App\Code\Tools;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class General
{
    // The details go to the server's log; the answer carries only a code.
    public static function error_message(\Throwable $exc, string $location): string
    {
        $reference = Str::random(8);
        Log::error("[$reference] $location: " . $exc->getMessage(), ['exception' => $exc]);
        \App\Code\Services\ProblemAlert::report($exc, $location);

        return 'failed';
    }

    public static function MailControl(string $email): bool
    {
        return mb_strlen($email) <= 255 && filter_var($email, FILTER_VALIDATE_EMAIL, FILTER_FLAG_EMAIL_UNICODE) !== false;
    }

    public static function PasswordControl(string $password): bool
    {
        return mb_strlen($password) >= 8 && mb_strlen($password) <= 200;
    }
}
