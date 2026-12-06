<?php

namespace App\Console\Commands;

use App\Models\auth\Users;
use Illuminate\Console\Command;

// Who may open the site's /admin page: php artisan ftt:admin you@example.com [--remove]
class SetAdmin extends Command
{
    protected $signature = 'ftt:admin {email} {--remove : take the admin right away}';

    protected $description = 'Make an account an admin (or take that away)';

    public function handle(): int
    {
        $user = Users::where('email', mb_strtolower($this->argument('email')))->first();
        if (!$user) {
            $this->error('No account with that e-mail. Register on the site first.');

            return self::FAILURE;
        }
        $user->type_id = $this->option('remove') ? Users::TYPE_TEACHER : Users::TYPE_ADMIN;
        $user->save();
        $this->info("{$user->email}: " . ($user->isAdmin() ? 'admin' : 'not an admin'));

        return self::SUCCESS;
    }
}
