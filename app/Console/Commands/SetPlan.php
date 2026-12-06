<?php

namespace App\Console\Commands;

use App\Models\auth\Users;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

// Turning Pro on or off by hand:
//   php artisan ftt:plan teacher@example.com pro --until=2027-12-31
//   php artisan ftt:plan teacher@example.com free
class SetPlan extends Command
{
    protected $signature = 'ftt:plan {email} {plan : free or pro} {--until= : last day of Pro, e.g. 2027-12-31; empty for no end}';

    protected $description = "Set a teacher's plan";

    public function handle(): int
    {
        $plan = $this->argument('plan');
        if (! in_array($plan, ['free', 'pro'], true)) {
            $this->error('The plan must be "free" or "pro".');

            return self::FAILURE;
        }
        $user = Users::where('email', mb_strtolower($this->argument('email')))->first();
        if (! $user) {
            $this->error('No account with that e-mail. The teacher has to sign in once first.');

            return self::FAILURE;
        }
        $until = $plan === 'pro' && $this->option('until') ? Carbon::parse($this->option('until'), $user->timezone ?: 'UTC')->endOfDay()->utc() : null;
        $user->setPlan($plan, $until, 'console');
        $this->info("{$user->email}: {$user->planName()}" . ($until ? " until {$until->copy()->setTimezone($user->timezone ?: 'UTC')->toDateString()}" : ''));

        return self::SUCCESS;
    }
}
