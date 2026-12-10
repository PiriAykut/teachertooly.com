<?php

use App\Http\Controllers\Api\SchoolApiController;
use Illuminate\Support\Facades\Route;

// The REST API of the school package, documented at /api-docs.
Route::get('teachers', [SchoolApiController::class, 'teachers']);
Route::get('classes', [SchoolApiController::class, 'classes']);
Route::get('attendance', [SchoolApiController::class, 'attendance']);
Route::get('analytics', [SchoolApiController::class, 'analytics']);

Route::prefix('teachers/{teacher}/classes/{class}')->whereNumber('teacher')->group(function () {
    Route::get('/', [SchoolApiController::class, 'classShow']);
    Route::put('/', [SchoolApiController::class, 'classSave']);
    Route::get('students', [SchoolApiController::class, 'studentsShow']);
    Route::put('students', [SchoolApiController::class, 'studentsSave']);
});
