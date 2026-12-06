<?php

namespace App\Mail;

use App\Models\ContactMessages;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

// Tells an admin that somebody wrote in the contact form.
class ContactAdminMail extends Mailable
{
    public function __construct(public ContactMessages $contact)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: config('seo.name') . ' contact: ' . $this->contact->subject,
            replyTo: [new Address($this->contact->email, $this->contact->name)],
        );
    }

    public function content(): Content
    {
        return new Content(view: 'mail.contact-admin', with: [
            'contact' => $this->contact,
            'link' => rtrim(config('project.site_url'), '/') . '/admin?tab=messages',
        ]);
    }
}
