<?php

namespace App\Code\Repositories;

use App\Models\Orders;
use App\Code\Services\Plan;
use App\Code\Services\Sessions;
use App\Code\Tools\General;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Code\Tools\Settings;
use App\Models\auth\Users;
use App\Models\ContactMessages;
use App\Models\Licenses;
use App\Models\Students;
use App\Code\Services\ClientTime;
use App\Code\Services\NewUserNotice;
use App\Code\Services\OrderService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;

// The accounts, for the site's /admin page. Every route here is behind ProjectAdmin.
class AdminClass extends Base
{
    use AdminAnalyticsTrait;
    use AdminContactTrait;
    use AdminModulesTrait;
    use AdminOrdersTrait;
    use AdminPricingTrait;

    // Who is signed in to the panel.
    public function api_me(): ResultClass
    {
        $user = $this->user();

        return $this->ok(['user' => ['id' => $user->id, 'email' => $user->email, 'name' => $user->name]]);
    }

    // {current_password, password}: the signed-in admin's own password.
    public function api_password(): ResultClass
    {
        // The same rules as in the app: every other device is signed out, this one stays in.
        return (new ProfileClass())->api_password();
    }

    public function api_logout(): ResultClass
    {
        $this->user()->currentAccessToken()->delete();

        return $this->ok();
    }

    // How paired devices sync, and whether the WebSocket server answers.
    private function syncView(): array
    {
        $socket = @fsockopen('127.0.0.1', config('project.socket_port'), $code, $message, 0.5);
        if ($socket) {
            fclose($socket);
        }

        return ['method' => Settings::get('sync_method', 'polling'), 'url' => config('project.socket_url'), 'running' => (bool) $socket];
    }

    public function api_sync_settings(): ResultClass
    {
        return $this->ok($this->syncView());
    }

    public function api_sync_settings_save(): ResultClass
    {
        $method = Read::get('method');
        if (!in_array($method, ['polling', 'websocket'], true)) {
            return $this->fail('bad_request');
        }
        Settings::set('sync_method', $method);

        return $this->ok($this->syncView());
    }

    private function row(Users $user): array
    {
        // Kept on the account, so signing out does not turn a teacher into "never seen".
        $seen = $user->last_seen_date ?? $user->tokens()->max('last_used_at');

        return [
            'id' => $user->id,
            'email' => $user->email,
            'name' => $user->name,
            'locale' => $user->langcode,
            'timezone' => $user->timezone,
            'plan' => $user->planName(),
            'pro_until' => $user->isPro() ? $user->pro_until?->toIso8601String() : null,
            'is_admin' => $user->isAdmin(),
            'pro_requested_at' => $user->isPro() ? null : $user->pro_requested_date?->toIso8601String(),
            'created_at' => $user->create_date?->toIso8601String(),
            'documents' => $user->documents()->count(),
            'classes' => $user->classrooms()->count(),
            'students' => Students::whereIn('classroom_id', $user->classrooms()->select('id'))->count(),
            // Open sign-ins to the app; the admin panel's own are not one.
            'devices' => $user->tokens()->where('name', '!=', 'admin-panel')->count(),
            'country_code' => $user->country_code,
            'city' => $user->city,
            'last_ip' => $user->last_ip,
            'last_seen' => $seen ? Carbon::parse($seen)->toIso8601String() : null,
        ];
    }

    // Why a licence is given by hand: asked every time.
    private function note(): ?string
    {
        $note = trim((string) Read::get('note', ''));

        return mb_strlen($note) >= 3 ? mb_substr($note, 0, 500) : null;
    }

    // Whether the paid plan is enforced.
    public function api_pro_settings(): ResultClass
    {
        return $this->ok(['active' => Plan::enforced(), 'closed' => Plan::closed(), 'trial_days' => Plan::TRIAL_DAYS]);
    }

    public function api_pro_settings_save(): ResultClass
    {
        if (!Read::has('active')) {
            return $this->fail('bad_request');
        }
        Settings::set('pro_active', filter_var(request()->input('active'), FILTER_VALIDATE_BOOLEAN) ? '1' : '0');

        return $this->api_pro_settings();
    }

    // {id, seats, pro_until, note}: a school package given to this account.
    public function api_corporate_grant(): ResultClass
    {
        try {
            $valid = Validator::make(request()->all(), [
                'seats' => ['required', 'integer', 'min:1', 'max:5000'],
                'pro_until' => ['required', 'date', 'after_or_equal:today'],
            ])->passes();
            if (!$valid) {
                return $this->fail('bad_request');
            }
            if (!$note = $this->note()) {
                return $this->fail('note_required');
            }
            if (!$user = $this->target()) {
                return $this->fail('not_found');
            }
            OrderService::givePackage($user, (int) Read::get('seats'), $this->until('pro', $user), $note, $this->user()->id);
            $user->forceFill(['pro_requested_date' => null])->save();

            return $this->ok(['user' => $this->row($user->fresh())]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_corporate_grant');
        }
    }

    // Pro that is still running.
    private function pro($query)
    {
        return $query->where('plan', 'pro')->where(fn ($q) => $q->whereNull('pro_until')->orWhere('pro_until', '>', now()));
    }

    private function free($query)
    {
        return $query->where(fn ($q) => $q->where('plan', '!=', 'pro')->orWhere('pro_until', '<=', now()));
    }

    // Asked for Pro and does not have it (yet, or any more).
    private function requested($query)
    {
        return $this->free($query->whereNotNull('pro_requested_date'));
    }

    private function planValid(): bool
    {
        return Validator::make(request()->all(), [
            'plan' => ['nullable', 'in:free,pro'],
            'pro_until' => ['nullable', 'date'],
        ])->passes();
    }

    // The last moment of the chosen day where the teacher is.
    private function until(string $plan, ?Users $user = null): ?Carbon
    {
        $until = Read::get('pro_until');

        return $plan === 'pro' && $until ? Carbon::parse($until, $user?->timezone ?: ClientTime::zone())->endOfDay()->utc() : null;
    }

    private function target(): ?Users
    {
        return Users::find((int) Read::get('id', 0));
    }

    // Signs the account out everywhere, but never the device the admin is using.
    private function signOutAll(Users $user): void
    {
        $query = $user->tokens();
        if ($user->is($this->user())) {
            $query->where('id', '!=', $this->user()->currentAccessToken()->id);
        }
        $query->get()->each(fn ($token) => Sessions::end($token));
    }

    // {id}: one account with its messages and licences. What it did, and when, comes from
    // dashboard and logs with {user: id}.
    public function api_user_detail(): ResultClass
    {
        try {
            if (!$user = $this->target()) {
                return $this->fail('not_found');
            }

            return $this->ok([
                'user' => $this->row($user),
                'messages' => ContactMessages::where('user_id', $user->id)->orderByDesc('id')->limit(20)->get()->map(fn (ContactMessages $contact) => $this->contactRow($contact))->all(),
                'licenses' => $user->licenses()->orderByDesc('id')->limit(20)->get()->map(fn (Licenses $license) => [
                    'id' => $license->id,
                    'source' => $license->source,
                    'start' => $license->start_date ? Carbon::parse($license->start_date)->toIso8601String() : null,
                    'end' => $license->end_date ? Carbon::parse($license->end_date)->toIso8601String() : null,
                    'active' => (int) $license->status === 1,
                    'note' => $license->note,
                ])->all(),
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_user_detail');
        }
    }

    // {search?, plan?: pro|free|requested|admin, sort?, page?}
    public function api_users(): ResultClass
    {
        try {
            $query = Users::query();
            match (Read::get('sort')) {
                'oldest' => $query->orderBy('id'),
                'email' => $query->orderBy('email'),
                'email_desc' => $query->orderByDesc('email'),
                'seen' => $query->orderByDesc('last_seen_date')->orderByDesc('id'),
                default => $query->orderByDesc('id'),
            };
            if ($search = (string) Read::get('search', '')) {
                $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search) . '%';
                $query->where(fn ($q) => $q->where('email', 'like', mb_strtolower($like))->orWhere('name', 'like', $like));
            }
            match (Read::get('plan')) {
                'pro' => $this->pro($query),
                'free' => $this->free($query),
                'requested' => $this->requested($query),
                'admin' => $query->where('type_id', Users::TYPE_ADMIN),
                default => null,
            };
            $page = $query->paginate(25);

            return $this->ok([
                'users' => array_map(fn (Users $user) => $this->row($user), $page->items()),
                'page' => $page->currentPage(),
                'pages' => $page->lastPage(),
                'found' => $page->total(),
                'stats' => [
                    'total' => Users::count(),
                    'pro' => $this->pro(Users::query())->count(),
                    // The same seven days as "Last 7 days" in the analyses, on the admin's clock.
                    'week' => Users::where('create_date', '>=', now(ClientTime::zone())->subDays(6)->startOfDay()->utc())->count(),
                    'requests' => $this->requested(Users::query())->count(),
                    'admins' => Users::where('type_id', Users::TYPE_ADMIN)->count(),
                ],
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_users');
        }
    }

    // {email, password, name?, plan?, pro_until?, locale?}: an account made by hand.
    public function api_user_add(): ResultClass
    {
        try {
            $email = Read::email();
            if (!General::MailControl($email)) {
                return $this->fail('bad_email');
            }
            if (!General::PasswordControl(Read::raw('password'))) {
                return $this->fail('weak_password');
            }
            if (!$this->planValid()) {
                return $this->fail('bad_request');
            }
            if (Read::get('plan') === 'pro' && !$this->note()) {
                return $this->fail('note_required');
            }
            if (Users::where('email', $email)->exists()) {
                return $this->fail('email_taken');
            }
            $user = Users::add($email, Read::raw('password'), (string) Read::get('name', ''), (string) Read::get('locale', 'en'));
            $user->create_user_id = $this->user()->id;
            if (filter_var(Read::get('is_admin'), FILTER_VALIDATE_BOOLEAN)) {
                $user->type_id = Users::TYPE_ADMIN;
            }
            $user->save();
            $plan = Read::get('plan', 'free');
            $user->setPlan($plan, $this->until($plan, $user), 'admin', $this->user()->id, $plan === 'pro' ? $this->note() : null);
            NewUserNotice::send($user, 'admin');
            OrderService::claim($user);

            return $this->ok(['user' => $this->row($user)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_user_add');
        }
    }

    // {id, plan: free|pro, pro_until?, note: required for pro}
    public function api_user_plan(): ResultClass
    {
        try {
            if (!Read::get('plan') || !$this->planValid()) {
                return $this->fail('bad_request');
            }
            if (Read::get('plan') === 'pro' && !$this->note()) {
                return $this->fail('note_required');
            }
            if (!$user = $this->target()) {
                return $this->fail('not_found');
            }
            // Either way the request has been dealt with.
            $user->pro_requested_date = null;
            $plan = Read::get('plan');
            $user->setPlan($plan, $this->until($plan, $user), 'admin', $this->user()->id, $plan === 'pro' ? $this->note() : null);

            return $this->ok(['user' => $this->row($user)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_user_plan');
        }
    }

    // {id, password}: a new password for a teacher who cannot get in.
    public function api_user_password(): ResultClass
    {
        try {
            if (!General::PasswordControl(Read::raw('password'))) {
                return $this->fail('weak_password');
            }
            if (!$user = $this->target()) {
                return $this->fail('not_found');
            }
            $user->password = Read::raw('password');
            $user->update_date = now();
            $user->update_user_id = $this->user()->id;
            $user->save();
            $this->signOutAll($user);

            return $this->ok(['user' => $this->row($user)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_user_password');
        }
    }

    // {id}
    public function api_user_signout(): ResultClass
    {
        try {
            if (!$user = $this->target()) {
                return $this->fail('not_found');
            }
            $this->signOutAll($user);

            return $this->ok(['user' => $this->row($user)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_user_signout');
        }
    }

    // {id, is_admin}: gives or takes away the admin role.
    public function api_user_role(): ResultClass
    {
        try {
            if (!Read::has('is_admin')) {
                return $this->fail('bad_request');
            }
            if (!$user = $this->target()) {
                return $this->fail('not_found');
            }
            // Nobody takes their own role away, so there is always an admin left.
            if ($user->is($this->user())) {
                return $this->fail('own_account');
            }
            $user->type_id = filter_var(request()->input('is_admin'), FILTER_VALIDATE_BOOLEAN) ? Users::TYPE_ADMIN : Users::TYPE_TEACHER;
            $user->update_date = now();
            $user->update_user_id = $this->user()->id;
            $user->save();

            return $this->ok(['user' => $this->row($user)]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_user_role');
        }
    }

    // {state?: active|expiring|expired|cancelled, search?, page?}: every licence, newest first.
    public function api_licenses(): ResultClass
    {
        try {
            $query = Licenses::with('user:id,email,name')->orderByDesc('id');
            Licenses::inState($query, (string) Read::get('state', ''));
            if ($search = (string) Read::get('search', '')) {
                $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search) . '%';
                $query->where(fn ($q) => $q->where('license_key', 'like', $like)->orWhereHas('user', fn ($u) => $u->where('email', 'like', $like)->orWhere('name', 'like', $like)));
            }
            $page = $query->paginate(25);
            $admins = Users::whereIn('id', array_filter(array_map(fn (Licenses $l) => $l->create_user_id, $page->items())))->pluck('email', 'id');
            $stats = [];
            foreach (['active', 'expiring', 'expired', 'cancelled'] as $state) {
                $stats[$state] = Licenses::inState(Licenses::query(), $state)->count();
            }

            return $this->ok([
                'licenses' => array_map(fn (Licenses $license) => [
                    'id' => $license->id,
                    'key' => $license->license_key,
                    'email' => $license->user?->email,
                    'timezone' => $license->user?->timezone,
                    'name' => $license->user?->name,
                    'source' => $license->source,
                    'given_by' => $admins[$license->create_user_id] ?? null,
                    'by_admin' => in_array($license->source, ['admin', 'corp-admin'], true),
                    'note' => $license->note,
                    'start' => $license->start_date->toIso8601String(),
                    'end' => $license->end_date?->toIso8601String(),
                    'cancelled' => $license->cancel_date?->toIso8601String(),
                    'state' => $license->state(),
                ], $page->items()),
                // School packages given from the panel (bought ones are under Orders).
                'packages' => Orders::with(['user:id,email,name', 'members.license'])->where('method', 'admin')->orderByDesc('id')->limit(100)->get()
                    ->map(fn (Orders $order) => [
                        'id' => $order->id,
                        'number' => $order->number,
                        'email' => $order->user?->email,
                        'seats' => $order->seats,
                        'used' => $order->members->count(),
                        'start' => $order->start_date?->toIso8601String(),
                        'end' => $order->end_date?->toIso8601String(),
                        'running' => $order->running(),
                        'note' => $order->note,
                        'given_by' => Users::find($order->decide_user_id)?->email,
                    ])->all(),
                'page' => $page->currentPage(),
                'pages' => $page->lastPage(),
                'found' => $page->total(),
                'stats' => $stats,
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_licenses');
        }
    }

    // {id}: ends a running licence; the account goes back to the free plan.
    public function api_license_cancel(): ResultClass
    {
        try {
            $license = Licenses::find((int) Read::get('id', 0));
            if (!$license || !in_array($license->state(), ['active', 'expiring'], true)) {
                return $this->fail('not_found');
            }
            $license->user->revoke($license, $this->user()->id);

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_license_cancel');
        }
    }

    // {id}: the account and everything stored for it.
    public function api_user_delete(): ResultClass
    {
        try {
            if (!$user = $this->target()) {
                return $this->fail('not_found');
            }
            if ($user->isAdmin()) {
                return $this->fail('is_admin');
            }
            $user->erase();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_user_delete');
        }
    }
}
