<?php

namespace App\Http\Middleware\Project;

use App\Code\Tools\ResultClass;
use App\Models\auth\Users;
use App\Code\Services\ClientTime;
use App\Code\Services\Sessions;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ProjectAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        // A passive account's old token is of no use either.
        // An admin panel token is not a sign-in to the app.
        if ((int) $request->user()?->status === Users::STATUS_ACTIVE && !$request->user()->onPanel()
            && !Sessions::superseded($request->user(), $request->user()->currentAccessToken())) {
            // Kept for what happens while the teacher is away, such as when Pro ends.
            $zone = ClientTime::valid($request->header('X-Timezone'));
            if ($zone && $zone !== $request->user()->timezone) {
                $request->user()->forceFill(['timezone' => $zone])->save();
            }

            // "Last seen" in the admin panel; written at most every five minutes.
            if (!$request->user()->last_seen_date?->gt(now()->subMinutes(5))) {
                $request->user()->forceFill(['last_seen_date' => now()])->save();
            }

            Sessions::note($request->user()->currentAccessToken());

            return $next($request);
        }

        return response()->json(new ResultClass(false, 'login_required', true));
    }
}
