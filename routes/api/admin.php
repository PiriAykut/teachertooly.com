<?php

use App\Http\Controllers\Api\AdminController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [AdminController::class, 'run']);
