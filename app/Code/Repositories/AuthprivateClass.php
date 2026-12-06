<?php

namespace App\Code\Repositories;

use App\Code\Tools\ResultClass;

class AuthprivateClass extends Base
{
    // Signs this device out.
    public function api_logout(): ResultClass
    {
        try {
            $this->user()->currentAccessToken()->delete();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AuthprivateClass->api_logout');
        }
    }
}
