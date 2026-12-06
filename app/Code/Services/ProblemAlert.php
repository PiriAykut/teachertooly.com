<?php

namespace App\Code\Services;

use App\Mail\ProblemMail;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

// A problem on the server (a failed request, a database that does not answer) is told to the
// admins by e-mail. The site itself carries on: the app is local first, so teachers keep
// working and what they change waits on the device until the server is back.
// This must never make things worse: it never throws, the same problem is mailed once in a
// while (not on every request), and the total per hour is limited.
class ProblemAlert
{
    public static function report(\Throwable|string $problem, string $where): void
    {
        try {
            $text = self::clean($problem instanceof \Throwable ? $problem->getMessage() : $problem);
            $kind = $problem instanceof \Throwable ? get_class($problem) : 'Problem';
            $cache = Cache::store(config('project.alert_cache'));

            // Same problem in the same place: once per window. Everything: a few per hour.
            if (!$cache->add('alert:' . md5("$where|$kind|$text"), 1, now()->addMinutes((int) config('project.alert_minutes')))) {
                return;
            }
            $hour = 'alert-hour:' . now()->format('YmdH');
            $cache->add($hour, 0, now()->addHour());
            if ($cache->increment($hour) > (int) config('project.alert_per_hour')) {
                return;
            }

            $recipients = self::recipients();
            if (!$recipients) {
                return;
            }
            $send = function () use ($recipients, $where, $kind, $text) {
                foreach ($recipients as $email) {
                    try {
                        Mail::to($email)->send(new ProblemMail($where, $kind, $text, now()->toDateTimeString()));
                    } catch (\Throwable $th) {
                        Log::warning('Problem alert could not be mailed: ' . $th->getMessage());
                    }
                }
            };
            // After the answer has gone, so a slow mail server does not slow the request.
            app()->runningInConsole() ? $send() : dispatch($send)->afterResponse();
        } catch (\Throwable $th) {
            Log::warning('Problem alert failed: ' . $th->getMessage());
        }
    }

    // The active admins; when the database itself is the problem, the addresses in .env.
    private static function recipients(): array
    {
        $fixed = array_filter(array_map('trim', explode(',', (string) config('project.alert_emails'))));
        try {
            $admins = Users::where('type_id', Users::TYPE_ADMIN)->where('status', Users::STATUS_ACTIVE)->pluck('email')->all();
        } catch (\Throwable) {
            $admins = [];
        }

        return array_values(array_unique(array_merge($admins, $fixed)));
    }

    // No SQL with its values (addresses, names): only the first line, cut short.
    private static function clean(string $message): string
    {
        $message = preg_split('/\s*\((?:Connection|SQL):/', $message)[0];

        return mb_substr(trim(strtok($message, "\n") ?: $message), 0, 300);
    }
}
