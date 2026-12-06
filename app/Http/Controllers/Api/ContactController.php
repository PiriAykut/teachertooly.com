<?php

namespace App\Http\Controllers\Api;

use App\Code\Repositories\ContactClass;
use App\Code\Tools\General;
use App\Code\Tools\ResultClass;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class ContactController extends Controller
{
    public function run(Request $request)
    {
        $rv = new ResultClass();

        try {
            $action = last($request->segments());

            $cls = new ContactClass();
            if (method_exists($cls, 'api_' . $action)) {
                $rv = $cls->{'api_' . $action}();
            } else {
                $rv->message = 'invalid_action';
            }
        } catch (\Exception $e) {
            $rv->message = General::error_message($e, 'ContactController->run');
        }

        return response()->json($rv);
    }
}
