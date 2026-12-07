<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;
use Throwable;

// Check that mail actually leaves the server: php artisan ftt:mail-test you@example.com
class MailTest extends Command
{
    protected $signature = 'ftt:mail-test {email : address that should receive the test}';

    protected $description = 'Send a test e-mail with the current mail settings';

    public function handle(): int
    {
        $to = mb_strtolower($this->argument('email'));
        if (! filter_var($to, FILTER_VALIDATE_EMAIL)) {
            $this->error('That is not an e-mail address.');

            return self::FAILURE;
        }

        $mailer = (string) config('mail.default');
        $from = (string) config('mail.from.address');
        $sent = now()->toDateTimeString();
        $this->line("Mailer: {$mailer}");
        $this->line("From: {$from}");

        try {
            Mail::raw(
                "TeacherTooly mail test.\nMailer: {$mailer}\nFrom: {$from}\nSent: {$sent}",
                function ($message) use ($to) {
                    $message->to($to)->subject((config('seo.name') ?: 'TeacherTooly') . ' mail test');
                }
            );
        } catch (Throwable $e) {
            $this->error('Mail was not sent: ' . $e->getMessage());

            return self::FAILURE;
        }

        if ($mailer === 'log') {
            $this->warn('MAIL_MAILER is "log", so the message was written to the log, not delivered.');
        }

        $this->info("Test e-mail handed to the {$mailer} mailer for {$to}.");

        return self::SUCCESS;
    }
}
