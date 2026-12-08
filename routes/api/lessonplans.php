<?php

use App\Http\Controllers\Api\LessonPlansController;
use Illuminate\Support\Facades\Route;

Route::post('/{slug}', [LessonPlansController::class, 'run']);
