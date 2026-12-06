<?php

use App\Http\Controllers\Api\ClassesController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [ClassesController::class, 'run']);
