<?php

use App\Http\Controllers\Api\PlayhookController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [PlayhookController::class, 'run']);
