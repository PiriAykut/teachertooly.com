<?php

use App\Http\Controllers\Api\AnalyticsController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [AnalyticsController::class, 'run']);
