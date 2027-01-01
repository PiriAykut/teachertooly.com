<?php

namespace App\Code\Repositories;

use App\Code\Services\Pricing;
use App\Code\Services\Visibility;
use App\Code\Tools\ResultClass;

// What the plans cost today, for anyone.
class PlansClass extends Base
{
    public function api_info(): ResultClass
    {
        try {
            return $this->ok(Pricing::shown());
        } catch (\Throwable $th) {
            return $this->error($th, 'PlansClass->api_info');
        }
    }

    // Which modules and tools are switched on, for every device.
    public function api_visibility(): ResultClass
    {
        try {
            return $this->ok(Visibility::shown());
        } catch (\Throwable $th) {
            return $this->error($th, 'PlansClass->api_visibility');
        }
    }
}
