<?php

namespace App\Code\Repositories;

use App\Code\Services\ClientOrigin;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\Tools;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

// Usage of the tools, by visitors with and without an account. The site keeps events on the
// device while there is no connection and sends them in batches.
class TrackClass extends Base
{
    // Anyone can call this, so the tool list can only grow this far by itself.
    private const MAX_AUTO_TOOLS = 300;

    // {visitor_id, session_id, timezone?, langcode?, screen?, referrer?, events: [{uid, tool, event, at, duration?}]}
    public function api_events(): ResultClass
    {
        try {
            $validator = Validator::make(request()->all(), [
                'visitor_id' => ['required', 'string', 'max:40'],
                'session_id' => ['required', 'string', 'max:40'],
                'timezone' => ['nullable', 'string', 'max:64'],
                'langcode' => ['nullable', 'string', 'max:8'],
                'screen' => ['nullable', 'string', 'max:12'],
                'referrer' => ['nullable', 'string', 'max:120'],
                'events' => ['required', 'array', 'max:100'],
                'events.*.uid' => ['required', 'string', 'max:40'],
                'events.*.tool' => ['required', 'string', 'regex:' . Tools::CODE],
                'events.*.event' => ['required', 'in:open,close,view'],
                'events.*.at' => ['required', 'date'],
                'events.*.duration' => ['nullable', 'integer', 'min:0', 'max:86400'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }

            $user = Auth::guard('sanctum')->user();
            if ($user && (int) $user->status !== 1) {
                $user = null;
            }
            $ip = request()->ip();
            $timezone = Read::get('timezone');
            $place = ClientOrigin::place($ip, $timezone);
            $common = $place + ClientOrigin::device((string) request()->userAgent()) + [
                'user_id' => $user?->id,
                'visitor_id' => Read::get('visitor_id'),
                'session_id' => Read::get('session_id'),
                'ip' => $ip,
                'timezone' => $timezone,
                'langcode' => Read::get('langcode'),
                'screen' => Read::get('screen'),
                'referrer' => Read::get('referrer'),
            ];

            $events = request()->input('events');
            $this->register(array_unique(array_column($events, 'tool')));

            $rows = array_map(function (array $event) use ($common) {
                $at = Carbon::parse($event['at'])->setTimezone(config('app.timezone'));
                // A device with a wrong clock must not write into the future or the far past.
                if ($at->isFuture() || $at->lt(now()->subDays(60))) {
                    $at = now();
                }

                return $common + [
                    'uid' => $event['uid'],
                    'tool_code' => $event['tool'],
                    'event' => $event['event'],
                    'duration' => $event['duration'] ?? null,
                    'create_date' => $at,
                ];
            }, $events);
            DB::table('usage_logs')->insertOrIgnore($rows);

            if ($user) {
                $user->forceFill([
                    'country_code' => $place['country_code'] ?? $user->country_code,
                    'city' => $place['city'] ?? $user->city,
                    'last_ip' => $ip,
                    'last_seen_date' => now(),
                ])->save();
            }

            return $this->ok(['accepted' => count($rows)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'TrackClass->api_events');
        }
    }

    // A code nobody defined in the admin panel is added by itself.
    private function register(array $codes): void
    {
        $known = Tools::whereIn('code', $codes)->pluck('code')->all();
        foreach (array_diff($codes, $known) as $code) {
            if (Tools::where('auto_created', true)->count() >= self::MAX_AUTO_TOOLS) {
                return;
            }
            Tools::firstOrCreate(['code' => $code], [
                'name' => ucfirst(str_replace(['.', '_', '-'], ' ', $code)),
                'auto_created' => true,
                'status' => 1,
                'create_date' => now(),
            ]);
        }
    }
}
