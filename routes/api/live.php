<?php

use App\Http\Controllers\Api\LiveController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [LiveController::class, 'run']);
