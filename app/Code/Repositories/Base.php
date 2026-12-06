<?php

namespace App\Code\Repositories;

use App\Code\Tools\General;
use App\Code\Tools\ResultClass;
use App\Models\auth\Users;
use Illuminate\Support\Facades\Auth;

class Base
{
    protected function user(): Users
    {
        return Auth::user();
    }

    protected function ok($data = null): ResultClass
    {
        return new ResultClass(true, '', null, $data);
    }

    protected function fail(string $message, $data = null): ResultClass
    {
        return new ResultClass(false, $message, null, $data);
    }

    protected function error(\Throwable $th, string $location): ResultClass
    {
        return $this->fail(General::error_message($th, $location));
    }
}
