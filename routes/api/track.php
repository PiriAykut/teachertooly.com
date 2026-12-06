<?php

use App\Http\Controllers\Api\TrackController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [TrackController::class, 'run']);
