<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

// Tells an admin that something went wrong on the server.
class ProblemMail extends Mailable
{
    public function __construct(public string $where, public string $kind, public string $text, public string $at)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: config('seo.name') . ' sunucu sorunu: ' . $this->where);
    }

    public function content(): Content
    {
        return new Content(view: 'mail.problem', with: ['site' => config('project.site_url')]);
    }
}
