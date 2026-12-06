<?php

use App\Http\Controllers\Api\AuthprivateController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [AuthprivateController::class, 'run']);
