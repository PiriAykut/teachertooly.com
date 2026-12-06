<?php

use App\Http\Controllers\Api\PairController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [PairController::class, 'run']);
