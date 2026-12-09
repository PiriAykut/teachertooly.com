<?php

use App\Http\Controllers\Api\BillingController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [BillingController::class, 'run']);
