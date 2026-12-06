<?php

use App\Http\Controllers\Api\SubscriptionhookController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [SubscriptionhookController::class, 'run']);
