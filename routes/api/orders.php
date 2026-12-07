<?php

use App\Http\Controllers\Api\OrdersController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [OrdersController::class, 'run']);
