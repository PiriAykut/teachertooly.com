<?php

namespace App\Mail;

use App\Models\Orders;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

// Tells the buyer their order was approved (Turkish or English).
class OrderApprovedMail extends Mailable
{
    public function __construct(public Orders $order)
    {
    }

    private function turkish(): bool
    {
        return str_starts_with((string) $this->order->user?->langcode, 'tr');
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: ($this->turkish() ? 'Siparişiniz onaylandı: ' : 'Your order was approved: ') . $this->order->number);
    }

    public function content(): Content
    {
        $tr = $this->turkish();
        $corporate = $this->order->plan === 'corporate';
        $until = $this->order->end_date?->format('d.m.Y');
        if ($corporate) {
            $what = $tr
                ? "{$this->order->seats} kullanıcılık kurumsal paketiniz açıldı. Profil sayfanızdan öğretmenlerin e-posta adreslerini ekleyin; Pro'yu siz de kullanacaksanız kendi adresinizi de ekleyin."
                : "Your school package for {$this->order->seats} users is open. Add your teachers' e-mail addresses on your profile page; add your own too if you will use Pro yourself.";
        } else {
            $what = $tr ? 'Pro hesabınızda aktif.' : 'Pro is active on your account.';
        }

        return new Content(view: 'mail.order', with: [
            'title' => $tr ? 'Siparişiniz onaylandı' : 'Your order was approved',
            'lines' => array_values(array_filter([$what, $until ? ($tr ? "$until tarihine kadar geçerlidir." : "Valid until $until.") : null])),
            'button' => $tr ? 'Profilimi aç' : 'Open my profile',
            'link' => rtrim(config('project.site_url'), '/') . '/profile',
        ]);
    }
}
