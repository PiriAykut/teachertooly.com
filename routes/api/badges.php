<?php

use App\Http\Controllers\Api\BadgesController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [BadgesController::class, 'run']);
