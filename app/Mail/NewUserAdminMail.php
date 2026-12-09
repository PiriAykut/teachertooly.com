<?php

namespace App\Mail;

use App\Models\auth\Users;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

// A new account, told to one admin in their own language (Turkish or English) and clock.
class NewUserAdminMail extends Mailable
{
    public function __construct(public Users $user, public string $how, public Users $admin)
    {
    }

    private function turkish(): bool
    {
        return str_starts_with((string) $this->admin->langcode, 'tr');
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: config('seo.name') . ($this->turkish() ? ' yeni kullanıcı: ' : ' new user: ') . $this->user->email);
    }

    public function content(): Content
    {
        $tr = $this->turkish();
        $how = [
            'form' => $tr ? 'Kayıt formu' : 'Sign-up form',
            'google' => 'Google',
            'admin' => $tr ? 'Yönetim panelinden eklendi' : 'Added in the admin panel',
        ][$this->how] ?? $this->how;

        $platform = [
            'web' => 'Web',
            'android' => $tr ? 'Mobil - Android' : 'Mobile - Android',
            'ios' => $tr ? 'Mobil - iOS' : 'Mobile - iOS',
            'admin' => $tr ? 'Yönetim paneli' : 'Admin panel',
        ][(string) $this->user->signup_platform] ?? null;

        return new Content(view: 'mail.new-user-admin', with: [
            'title' => $tr ? 'Yeni bir kullanıcı kaydoldu' : 'A new user signed up',
            'rows' => array_filter([
                ($tr ? 'Ad' : 'Name') => $this->user->name,
                ($tr ? 'E-posta' : 'E-mail') => $this->user->email,
                ($tr ? 'Kayıt yolu' : 'How') => $how,
                'Platform' => $platform,
                ($tr ? 'Ülke' : 'Country') => $this->how === 'admin' ? null : $this->user->country_code,
                ($tr ? 'Şehir' : 'City') => $this->how === 'admin' ? null : $this->user->city,
                ($tr ? 'Dil' : 'Language') => $this->user->langcode,
                // An account added in the panel carries the admin's address, not its owner's.
                'IP' => $this->how === 'admin' ? null : $this->user->create_ip,
                ($tr ? 'Zaman' : 'Time') => $this->user->create_date?->timezone($this->admin->timezone ?: 'UTC')->format('d.m.Y H:i T'),
            ]),
            'button' => $tr ? 'Yönetim panelinde aç' : 'Open in the admin panel',
            'link' => rtrim(config('project.site_url'), '/') . '/admin?tab=users',
        ]);
    }
}
