<?php

namespace App\Code\Repositories;

use App\Code\Tools\General;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Mail\ContactReplyMail;
use App\Models\ContactMessages;
use App\Models\ContactReplies;
use Illuminate\Support\Facades\Mail;

// The contact form's messages, for the "messages" tab of /admin.
trait AdminContactTrait
{
    private function contactRow(ContactMessages $contact): array
    {
        return [
            'id' => $contact->id,
            'name' => $contact->name,
            'email' => $contact->email,
            'subject' => $contact->subject,
            'preview' => mb_substr($contact->message, 0, 140),
            'locale' => $contact->locale,
            'status' => $contact->status,
            'member' => $contact->user_id !== null,
            'created_at' => $contact->create_date?->toIso8601String(),
        ];
    }

    private function contactView(ContactMessages $contact): array
    {
        return $this->contactRow($contact) + [
            'message' => $contact->message,
            'ip' => $contact->ip,
            // The account the writer was signed in to.
            'account' => $contact->user ? $this->row($contact->user) : null,
            'replies' => $contact->replies()->with('user')->get()->map(fn (ContactReplies $reply) => [
                'id' => $reply->id,
                'body' => $reply->body,
                'by' => $reply->user?->email,
                'created_at' => $reply->create_date?->toIso8601String(),
            ])->all(),
        ];
    }

    private function contactStats(): array
    {
        $counts = ContactMessages::selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        return collect(ContactMessages::STATUSES)->mapWithKeys(fn (string $status) => [$status => (int) ($counts[$status] ?? 0)])->all();
    }

    private function contactTarget(): ?ContactMessages
    {
        return ContactMessages::find((int) Read::get('id', 0));
    }

    // {status?, search?, page?}
    public function api_messages(): ResultClass
    {
        try {
            $query = ContactMessages::query()->orderByDesc('id');
            if (in_array($status = Read::get('status'), ContactMessages::STATUSES, true)) {
                $query->where('status', $status);
            }
            if ($search = (string) Read::get('search', '')) {
                $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search) . '%';
                $query->where(fn ($q) => $q->where('email', 'like', $like)->orWhere('name', 'like', $like)
                    ->orWhere('subject', 'like', $like)->orWhere('message', 'like', $like));
            }
            $page = $query->paginate(25);

            return $this->ok([
                'messages' => array_map(fn (ContactMessages $contact) => $this->contactRow($contact), $page->items()),
                'page' => $page->currentPage(),
                'pages' => $page->lastPage(),
                'found' => $page->total(),
                'stats' => $this->contactStats(),
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_messages');
        }
    }

    // {id}: opening a new message marks it read.
    public function api_message(): ResultClass
    {
        try {
            if (!$contact = $this->contactTarget()) {
                return $this->fail('not_found');
            }
            if ($contact->status === 'new') {
                $contact->update(['status' => 'open', 'update_date' => now()]);
            }

            return $this->ok(['message' => $this->contactView($contact)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_message');
        }
    }

    // {id, body}: recorded only when the mail has really been handed over.
    public function api_message_reply(): ResultClass
    {
        try {
            if (!$contact = $this->contactTarget()) {
                return $this->fail('not_found');
            }
            $body = trim(Read::raw('body'));
            if ($body === '' || mb_strlen($body) > 10000) {
                return $this->fail('bad_request');
            }
            try {
                Mail::to($contact->email)->send(new ContactReplyMail($contact, $body, $this->user()->email));
            } catch (\Throwable $th) {
                General::error_message($th, 'AdminClass->api_message_reply');

                return $this->fail('mail_failed');
            }
            ContactReplies::create(['message_id' => $contact->id, 'user_id' => $this->user()->id, 'body' => $body, 'create_date' => now()]);
            $contact->update(['status' => 'answered', 'update_date' => now()]);

            return $this->ok(['message' => $this->contactView($contact)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_message_reply');
        }
    }

    // {id, status}
    public function api_message_status(): ResultClass
    {
        try {
            if (!$contact = $this->contactTarget()) {
                return $this->fail('not_found');
            }
            if (!in_array($status = Read::get('status'), ContactMessages::STATUSES, true)) {
                return $this->fail('bad_request');
            }
            $contact->update(['status' => $status, 'update_date' => now()]);

            return $this->ok(['message' => $this->contactView($contact)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_message_status');
        }
    }

    // {id}
    public function api_message_delete(): ResultClass
    {
        try {
            if (!$contact = $this->contactTarget()) {
                return $this->fail('not_found');
            }
            $contact->replies()->delete();
            $contact->delete();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_message_delete');
        }
    }
}
