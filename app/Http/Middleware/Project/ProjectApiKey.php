<?php

namespace App\Http\Middleware\Project;

use App\Code\Services\School;
use App\Code\Tools\ResultClass;
use App\Models\ApiKeys;
use App\Models\auth\Users;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// The REST API (/api/v1): a key in "Authorization: Bearer", whose owner has a school package
// running. No sign-in token works here, and the key works nowhere else.
class ProjectApiKey
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = (string) $request->bearerToken();
        $key = str_starts_with($token, 'ttk_') ? ApiKeys::with('user')->where('key_hash', ApiKeys::hash($token))->first() : null;
        if (!$key || (int) $key->user?->status !== Users::STATUS_ACTIVE) {
            return response()->json(new ResultClass(false, 'invalid_key'), 401);
        }
        if (School::orders($key->user)->isEmpty()) {
            return response()->json(new ResultClass(false, 'package_inactive'), 403);
        }
        // Written at most once a minute.
        if (!$key->last_used_date?->gt(now()->subMinute())) {
            $key->forceFill(['last_used_date' => now()])->save();
        }
        $request->attributes->set('school_owner', $key->user);

        return $next($request);
    }
}
