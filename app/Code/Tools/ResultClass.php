<?php

namespace App\Code\Tools;

// Every answer of the API. `message` is a short code the site turns into a sentence
// in the teacher's language.
class ResultClass
{
    public $status = false;
    public $message = '';
    public $data = null;

    public function __construct($status = false, $message = '', $relogin = null, $data = null)
    {
        $this->status = $status;
        $this->message = $message;
        $this->data = $data;
        if ($relogin) {
            $this->{'relogin'} = true;
        }
    }
}
