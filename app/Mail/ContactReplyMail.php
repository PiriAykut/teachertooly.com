<?php

namespace App\Mail;

use App\Models\ContactMessages;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

// An admin's answer to a contact message, sent to the person who wrote.
class ContactReplyMail extends Mailable
{
    public function __construct(public ContactMessages $contact, public string $body, public string $answerTo)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Re: ' . $this->contact->subject, replyTo: [new Address($this->answerTo)]);
    }

    public function content(): Content
    {
        return new Content(view: 'mail.contact-reply', with: [
            'contact' => $this->contact,
            'body' => $this->body,
            'rtl' => in_array($this->contact->locale, ['ar', 'ur'], true),
        ]);
    }
}
