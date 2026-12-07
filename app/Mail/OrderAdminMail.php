<?php

namespace App\Mail;

use App\Models\auth\Users;
use App\Models\Orders;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

// A new order, told to one admin in their own language (Turkish or English).
class OrderAdminMail extends Mailable
{
    public function __construct(public Orders $order, public Users $admin)
    {
    }

    private function turkish(): bool
    {
        return str_starts_with((string) $this->admin->langcode, 'tr');
    }

    private function title(): string
    {
        if ($this->order->method === 'transfer') {
            return $this->turkish() ? 'Havale/EFT onay bekliyor' : 'A bank transfer is waiting for approval';
        }

        return $this->turkish() ? 'Yeni sipariş' : 'New order';
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: config('seo.name') . ' ' . $this->title() . ': ' . $this->order->number);
    }

    public function content(): Content
    {
        $tr = $this->turkish();
        $order = $this->order;
        $method = ['apple_pay' => 'Apple Pay', 'google_pay' => 'Google Pay', 'card' => $tr ? 'Kredi kartı' : 'Card', 'transfer' => $tr ? 'Havale/EFT' : 'Bank transfer'][$order->method] ?? $order->method;
        $plan = $order->plan === 'corporate'
            ? ($tr ? "Kurumsal, {$order->seats} kullanıcı, yıllık" : "School, {$order->seats} users, yearly")
            : 'Pro, ' . ($order->period === 'monthly' ? ($tr ? 'aylık' : 'monthly') : ($tr ? 'yıllık' : 'yearly'));

        return new Content(view: 'mail.order', with: [
            'title' => $this->title(),
            'lines' => [
                ($tr ? 'Sipariş no: ' : 'Order: ') . $order->number,
                ($tr ? 'Alıcı: ' : 'Buyer: ') . ($order->billing['name'] ?? '') . ' (' . $order->user?->email . ')',
                ($tr ? 'Paket: ' : 'Package: ') . $plan,
                ($tr ? 'Tutar: ' : 'Total: ') . number_format($order->total, 2) . ' ' . $order->currency,
                ($tr ? 'Yöntem: ' : 'Method: ') . $method,
            ],
            'button' => $tr ? 'Yönetim panelinde aç' : 'Open in the admin panel',
            'link' => rtrim(config('project.site_url'), '/') . '/admin?tab=orders',
        ]);
    }
}
