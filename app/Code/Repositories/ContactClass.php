<?php

namespace App\Code\Repositories;

use App\Code\Tools\General;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Mail\ContactAdminMail;
use App\Models\auth\Users;
use App\Models\ContactMessages;
use Illuminate\Support\Facades\Mail;

// The site's contact form: no account is needed.
class ContactClass extends Base
{
    // {name, email, subject, message, locale?, website?}
    public function api_send(): ResultClass
    {
        try {
            // A field people never see: whoever fills it is a robot, and is told nothing.
            if (Read::raw('website') !== '') {
                return $this->ok();
            }
            $name = trim(preg_replace('/\s+/u', ' ', Read::raw('name')));
            $subject = trim(preg_replace('/\s+/u', ' ', Read::raw('subject')));
            $message = trim(Read::raw('message'));
            $email = Read::email();
            if ($name === '' || $subject === '' || $message === ''
                || mb_strlen($name) > 80 || mb_strlen($subject) > 150 || mb_strlen($message) > 5000) {
                return $this->fail('bad_request');
            }
            if (!General::MailControl($email) || mb_strlen($email) > 190) {
                return $this->fail('bad_email');
            }
            $contact = ContactMessages::create([
                'name' => $name,
                'email' => $email,
                'subject' => $subject,
                'message' => $message,
                'locale' => mb_substr((string) Read::get('locale', 'en'), 0, 8),
                'ip' => request()->ip(),
                'status' => 'new',
                'create_date' => now(),
            ]);
            // After the answer has gone, so a slow or failing mail server never loses a message.
            dispatch(fn () => self::tellAdmins($contact->id))->afterResponse();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'ContactClass->api_send');
        }
    }

    // One mail each, so the admins don't see each other's addresses.
    public static function tellAdmins(int $id): void
    {
        $contact = ContactMessages::find($id);
        if (!$contact) {
            return;
        }
        $admins = Users::where('type_id', Users::TYPE_ADMIN)->where('status', Users::STATUS_ACTIVE)->pluck('email');
        foreach ($admins as $email) {
            try {
                Mail::to($email)->send(new ContactAdminMail($contact));
            } catch (\Throwable $th) {
                General::error_message($th, 'ContactClass::tellAdmins');
            }
        }
    }
}
