<?php

namespace App\Console\Commands;

use App\Code\Services\Plan;
use App\Code\Tools\General;
use App\Mail\LicenseMail;
use App\Models\Licenses;
use App\Models\Orders;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

// Follows how long licences last: warns a week and a day before the end, and at the end puts
// the account on the free plan and says so. Pro already stops at its end date by itself
// (Users::isPro), so a missed run loses only the mails. Runs every hour (routes/console.php).
class TrackLicenses extends Command
{
    protected $signature = 'ftt:licenses';
    protected $description = 'Warn about ending licences and close the ones that ended';

    // An end older than this is closed without a mail (the command was not running then).
    private const LATE_DAYS = 3;

    public function handle(): int
    {
        $sent = 0;
        // While the packages are closed everything is free and nothing can be renewed: no mails.
        $closed = Plan::closed();
        foreach (Licenses::with('user')->where('status', 1)->where('notice', '<', 3)->whereNotNull('end_date')->where('end_date', '<=', now()->addDays(7))->get() as $license) {
            $stage = $this->stage($license->end_date);
            $user = $license->user;
            if ($stage <= $license->notice || !$user) {
                continue;
            }
            if ($stage === 3) {
                $user->refreshPlan(null);
            }
            // Another licence that lasts longer: for the teacher nothing ends here.
            $longer = $user->licenses()->where('status', 1)->where('id', '!=', $license->id)
                ->where(fn ($q) => $q->whereNull('end_date')->orWhere('end_date', '>', $license->end_date))->exists();
            $link = str_starts_with($license->source, 'corp') ? '/profile' : '/checkout?plan=pro';
            if ($longer || $closed || $this->tooLate($license->end_date) || $this->send($user->email, new LicenseMail($user, $license->end_date, $stage === 3, false, $link), $sent)) {
                $license->forceFill(['notice' => $stage])->save();
            }
        }

        // The buyer of a school package is the one who can renew it.
        foreach (Orders::with('user')->where('plan', 'corporate')->where('status', 'approved')->where('notice', '<', 3)->where('end_date', '<=', now()->addDays(7))->get() as $order) {
            $stage = $this->stage($order->end_date);
            if ($stage <= $order->notice || !$order->user) {
                continue;
            }
            $mail = new LicenseMail($order->user, $order->end_date, $stage === 3, true, "/checkout?plan=corporate&users={$order->seats}");
            if ($closed || $this->tooLate($order->end_date) || $this->send($order->user->email, $mail, $sent)) {
                $order->update(['notice' => $stage]);
            }
        }
        $this->info("Mails sent: $sent");

        return self::SUCCESS;
    }

    // 1: within a week, 2: within a day, 3: over.
    private function stage($end): int
    {
        return $end->isPast() ? 3 : ($end->lte(now()->addDay()) ? 2 : 1);
    }

    private function tooLate($end): bool
    {
        return $end->lt(now()->subDays(self::LATE_DAYS));
    }

    // A mail that did not go is tried again on the next run.
    private function send(string $to, LicenseMail $mail, int &$sent): bool
    {
        try {
            Mail::to($to)->send($mail);
            $sent++;

            return true;
        } catch (\Throwable $th) {
            General::error_message($th, 'TrackLicenses');

            return false;
        }
    }
}
