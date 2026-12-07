<?php

namespace App\Http\Middleware\Project;

use App\Code\Tools\ResultClass;
use App\Models\auth\Users;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// The admin panel's door: an active admin who signed in on the panel itself.
class ProjectAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user?->isAdmin() && (int) $user->status === Users::STATUS_ACTIVE && $user->onPanel()) {
            return $next($request);
        }

        return response()->json(new ResultClass(false, 'forbidden'));
    }
}
