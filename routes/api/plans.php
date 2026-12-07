<?php

use App\Http\Controllers\Api\PlansController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [PlansController::class, 'run']);
