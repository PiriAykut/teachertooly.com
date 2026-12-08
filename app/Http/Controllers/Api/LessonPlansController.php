<?php

namespace App\Http\Controllers\Api;

use App\Code\Repositories\LessonPlansClass;
use App\Code\Tools\General;
use App\Code\Tools\ResultClass;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class LessonPlansController extends Controller
{
    public function run(Request $request)
    {
        $rv = new ResultClass();

        try {
            $action = last($request->segments());

            $cls = new LessonPlansClass();
            if (method_exists($cls, 'api_' . $action)) {
                $rv = $cls->{'api_' . $action}();
            } else {
                $rv->message = 'invalid_action';
            }
        } catch (\Exception $e) {
            $rv->message = General::error_message($e, 'LessonPlansController->run');
        }

        // A file is sent as it is, everything else as JSON.
        if ($rv instanceof \Symfony\Component\HttpFoundation\StreamedResponse) {
            return $rv;
        }

        return response()->json($rv);
    }
}
