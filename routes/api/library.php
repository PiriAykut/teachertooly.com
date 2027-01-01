<?php

use App\Http\Controllers\Api\LibraryController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [LibraryController::class, 'run']);
