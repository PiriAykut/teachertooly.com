<?php

namespace App\Http\Middleware\Project;

use App\Code\Tools\ResultClass;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ProjectAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->isAdmin()) {
            return $next($request);
        }

        return response()->json(new ResultClass(false, 'forbidden'));
    }
}
