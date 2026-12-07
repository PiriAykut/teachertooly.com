<?php

use App\Http\Controllers\Api\AdminauthController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [AdminauthController::class, 'run']);
