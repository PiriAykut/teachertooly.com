<?php

use App\Http\Controllers\Api\AquariumController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [AquariumController::class, 'run']);
