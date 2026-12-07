<?php

namespace App\Console\Commands;

use App\Code\Tools\General;
use App\Models\auth\Users;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

// Who may sign in to the admin panel: php artisan ftt:admin you@example.com [--password] [--remove]
// A missing account is made. --password asks for a new one, typed unseen.
class SetAdmin extends Command
{
    protected $signature = 'ftt:admin {email} {--password : ask for a new password} {--remove : take the admin right away}';

    protected $description = 'Make an account an admin (or take that away)';

    public function handle(): int
    {
        $email = mb_strtolower(trim($this->argument('email')));
        $user = Users::where('email', $email)->first();
        if (!$user && ($this->option('remove') || !General::MailControl($email))) {
            $this->error('No account with that e-mail.');

            return self::FAILURE;
        }

        $password = null;
        if ($this->option('password')) {
            $password = (string) $this->secret('New password (at least 8 characters)');
            if (!General::PasswordControl($password) || $password !== (string) $this->secret('The same password again')) {
                $this->error('Too short, or the two are not the same. Nothing was changed.');

                return self::FAILURE;
            }
        }

        $made = !$user;
        $user ??= Users::add($email, Str::random(40), '', 'tr');
        $user->type_id = $this->option('remove') ? Users::TYPE_TEACHER : Users::TYPE_ADMIN;
        if ($password !== null) {
            $user->password = $password;
            // Signed out everywhere, as after any password change.
            $user->tokens()->delete();
        }
        $user->save();

        $this->info("{$user->email}: " . ($user->isAdmin() ? 'admin' : 'not an admin') . ($made ? ' (new account)' : ''));
        if ($made && $password === null) {
            $this->warn("Set its password: php artisan ftt:admin {$user->email} --password");
        }

        return self::SUCCESS;
    }
}
