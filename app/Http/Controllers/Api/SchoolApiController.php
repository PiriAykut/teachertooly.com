<?php

namespace App\Http\Controllers\Api;

use App\Code\Repositories\SchoolApiClass;
use App\Code\Tools\General;
use App\Code\Tools\ResultClass;
use App\Http\Controllers\Controller;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// The REST API. Unlike the app's own addresses, a failure has an HTTP status of its own.
class SchoolApiController extends Controller
{
    private const CODES = ['not_found' => 404, 'bad_request' => 422, 'too_large' => 422, 'too_many' => 422, 'failed' => 500];

    public function teachers(Request $request): JsonResponse
    {
        return $this->answer($request, fn (SchoolApiClass $api) => $api->teachers());
    }

    public function classes(Request $request): JsonResponse
    {
        return $this->answer($request, fn (SchoolApiClass $api) => $api->classes());
    }

    public function classShow(Request $request, int $teacher, string $class): JsonResponse
    {
        return $this->answer($request, fn (SchoolApiClass $api) => $api->classShow($teacher, $class));
    }

    public function classSave(Request $request, int $teacher, string $class): JsonResponse
    {
        return $this->answer($request, fn (SchoolApiClass $api) => $api->classSave($teacher, $class));
    }

    public function studentsShow(Request $request, int $teacher, string $class): JsonResponse
    {
        return $this->answer($request, fn (SchoolApiClass $api) => $api->studentsShow($teacher, $class));
    }

    public function studentsSave(Request $request, int $teacher, string $class): JsonResponse
    {
        return $this->answer($request, fn (SchoolApiClass $api) => $api->studentsSave($teacher, $class));
    }

    public function attendance(Request $request): JsonResponse
    {
        return $this->answer($request, fn (SchoolApiClass $api) => $api->attendance());
    }

    public function analytics(Request $request): JsonResponse
    {
        return $this->answer($request, fn (SchoolApiClass $api) => $api->analytics());
    }

    private function answer(Request $request, Closure $work): JsonResponse
    {
        try {
            $result = $work(new SchoolApiClass($request->attributes->get('school_owner')));
        } catch (\Throwable $th) {
            $result = new ResultClass(false, General::error_message($th, 'SchoolApiController'));
        }
        $code = $result->status ? (($result->data['created'] ?? false) ? 201 : 200) : (self::CODES[$result->message] ?? 400);

        return response()->json($result, $code, ['Cache-Control' => 'no-store']);
    }
}
