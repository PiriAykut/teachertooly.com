<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

// Usage logs hold IP addresses, so they are not kept for ever.
class PruneLogs extends Command
{
    protected $signature = 'ftt:prune-logs {--days= : keep this many days}';

    protected $description = 'Delete old usage logs';

    public function handle(): int
    {
        $days = (int) ($this->option('days') ?? config('project.log_days'));
        if ($days < 1) {
            $this->error('Days must be at least 1.');

            return self::FAILURE;
        }
        $deleted = DB::table('usage_logs')->where('create_date', '<', now()->subDays($days))->delete();
        $this->info("Deleted $deleted log rows older than $days days.");

        return self::SUCCESS;
    }
}
