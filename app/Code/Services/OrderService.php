<?php

namespace App\Code\Services;

use App\Code\Tools\General;
use App\Mail\OrderAdminMail;
use App\Mail\OrderApprovedMail;
use App\Mail\SeatInviteMail;
use App\Models\auth\Users;
use App\Models\Licenses;
use App\Models\Orders;
use App\Models\OrderSeats;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

// What happens to an order: its price, approving it, and a school's list of people.
class OrderService
{
    // The price today, worked out here and never taken from the page.
    public static function quote(string $plan, string $period, int $seats): ?array
    {
        $day = Pricing::today();
        $discount = Pricing::discount($plan, $day);
        $discount = $discount ? ['percent' => (int) $discount->percent, 'until' => $discount->end_date] : null;
        $data = Pricing::price($plan, $day)['data'];
        if ($plan === 'corporate') {
            if ($seats < $data['min_users'] || $seats > $data['max_users']) {
                return null;
            }
            $usual = (float) $data['tiers'][0]['price'];
            $unit = Pricing::final(Pricing::unit($data['tiers'], $seats), $discount);
            $period = 'yearly';
        } else {
            $seats = 1;
            $usual = (float) $data[$period];
            $unit = Pricing::final($usual, $discount);
        }

        return [
            'plan' => $plan, 'period' => $period, 'seats' => $seats, 'usual_price' => $usual, 'unit_price' => $unit,
            'total' => round($unit * $seats, 2), 'currency' => Pricing::CURRENCY, 'discount' => $discount,
        ];
    }

    public static function create(Users $user, array $quote, string $method, array $billing): Orders
    {
        $order = Orders::create([
            'number' => 'TT-' . strtoupper(Str::random(8)),
            'user_id' => $user->id,
            'plan' => $quote['plan'],
            'period' => $quote['period'],
            'seats' => $quote['seats'],
            'unit_price' => $quote['unit_price'],
            'total' => $quote['total'],
            'currency' => $quote['currency'],
            'discount_percent' => $quote['discount']['percent'] ?? 0,
            'method' => $method,
            'billing' => $billing,
            'status' => 'pending',
            'ip' => request()->ip(),
            'create_date' => now(),
        ]);
        $id = $order->id;
        dispatch(fn () => self::tellAdmins($id))->afterResponse();

        return $order;
    }

    // One mail each, so the admins don't see each other's addresses.
    public static function tellAdmins(int $id): void
    {
        $order = Orders::with('user')->find($id);
        if (!$order) {
            return;
        }
        foreach (Users::where('type_id', Users::TYPE_ADMIN)->where('status', Users::STATUS_ACTIVE)->get() as $admin) {
            self::mail($admin->email, new OrderAdminMail($order, $admin));
        }
    }

    // The money has arrived: the package starts now. A renewed Pro adds to what is left.
    public static function approve(Orders $order, ?int $by = null): bool
    {
        $done = DB::transaction(function () use ($order, $by) {
            // Two admins pressing at once must not give it twice.
            if (Orders::lockForUpdate()->find($order->id)?->status !== 'pending') {
                return false;
            }
            $user = $order->user;
            $from = $order->plan === 'pro' && $user->isPro() && $user->pro_until ? $user->pro_until->copy() : now();
            $end = $order->period === 'monthly' ? $from->addMonthNoOverflow() : $from->addYearNoOverflow();
            $order->update(['status' => 'approved', 'start_date' => now(), 'end_date' => $end, 'decide_user_id' => $by, 'decide_date' => now()]);
            if ($order->plan === 'pro') {
                $license = $user->grant('order', $end, $by);
                $order->update(['license_id' => $license->id]);
                $user->forceFill(['pro_requested_date' => null])->save();
            }

            return true;
        });
        if ($done) {
            self::mail($order->user->email, new OrderApprovedMail($order));
        }

        return $done;
    }

    public static function reject(Orders $order, int $by): bool
    {
        if ($order->status !== 'pending') {
            return false;
        }

        return $order->update(['status' => 'rejected', 'decide_user_id' => $by, 'decide_date' => now()]);
    }

    // Takes back an approved order: whatever it gave is closed.
    public static function cancel(Orders $order, ?int $by): bool
    {
        if ($order->status !== 'approved') {
            return false;
        }
        DB::transaction(function () use ($order, $by) {
            self::close($order->license_id, $by);
            foreach ($order->members as $seat) {
                self::take($seat, $by);
            }
            $order->update(['status' => 'cancelled', 'decide_user_id' => $by, 'decide_date' => now()]);
        });

        return true;
    }

    // The school's list as it is now to be. An address taken off loses what this package gave
    // it; a new one gets Pro at once when it has an account, otherwise when it makes one.
    public static function members(Orders $order, array $emails, string $language): void
    {
        $new = [];
        DB::transaction(function () use ($order, $emails, &$new) {
            $old = $order->members()->get()->keyBy('email');
            foreach ($old as $email => $seat) {
                if (!in_array($email, $emails, true)) {
                    self::take($seat, $order->user_id);
                    $seat->delete();
                }
            }
            foreach (array_values($emails) as $position => $email) {
                $seat = $old->get($email) ?? OrderSeats::create(['order_id' => $order->id, 'position' => $position, 'email' => $email, 'create_date' => now()]);
                $seat->position = $position;
                $account = Users::where('email', $email)->where('status', Users::STATUS_ACTIVE)->first();
                if ($account && !$seat->license()->exists()) {
                    self::give($seat, $order, $account);
                }
                $seat->save();
                if (!$old->has($email)) {
                    $new[] = [$email, $account !== null];
                }
            }
        });
        if ($new) {
            $id = $order->id;
            dispatch(function () use ($id, $new, $language) {
                $order = Orders::with('user')->find($id);
                foreach ($new as [$email, $registered]) {
                    self::mail($email, new SeatInviteMail($order, $email, $registered, $language));
                }
            })->afterResponse();
        }
    }

    // An account was just made: any package waiting for its address starts for it.
    public static function claim(Users $user): void
    {
        try {
            foreach (OrderSeats::where('email', $user->email)->whereDoesntHave('license')->with('order')->get() as $seat) {
                if ($seat->order->running()) {
                    self::give($seat, $seat->order, $user);
                    $seat->save();
                }
            }
        } catch (\Throwable $th) {
            // Signing up must work even if this does not.
            General::error_message($th, 'OrderService::claim');
        }
    }

    // A school package given from the panel, with nothing to pay. Its owner takes the first
    // place and lists the others on their profile, like a bought one.
    public static function givePackage(Users $user, int $seats, \DateTimeInterface $end, string $note, int $by): Orders
    {
        return DB::transaction(function () use ($user, $seats, $end, $note, $by) {
            $order = Orders::create([
                'number' => 'TT-' . strtoupper(Str::random(8)), 'user_id' => $user->id, 'plan' => 'corporate', 'period' => 'yearly',
                'seats' => $seats, 'unit_price' => 0, 'total' => 0, 'currency' => Pricing::CURRENCY, 'discount_percent' => 0,
                'method' => 'admin', 'billing' => ['name' => $user->name ?: $user->email], 'status' => 'approved',
                'start_date' => now(), 'end_date' => $end, 'decide_user_id' => $by, 'decide_date' => now(), 'create_date' => now(),
                'note' => $note,
            ]);
            $seat = OrderSeats::create(['order_id' => $order->id, 'position' => 0, 'email' => $user->email, 'create_date' => now()]);
            self::give($seat, $order, $user);
            $seat->save();

            return $order;
        });
    }

    private static function give(OrderSeats $seat, Orders $order, Users $account): void
    {
        $byHand = $order->method === 'admin';
        $seat->user_id = $account->id;
        $seat->license_id = $account->grant($byHand ? 'corp-admin' : 'corp', $order->end_date,
            $byHand ? $order->decide_user_id : $order->user_id, $byHand ? $order->note : null)->id;
    }

    private static function take(OrderSeats $seat, ?int $by): void
    {
        self::close($seat->license_id, $by);
        $seat->update(['license_id' => null, 'user_id' => null]);
    }

    private static function close(?int $id, ?int $by): void
    {
        $license = $id ? Licenses::find($id) : null;
        if ($license && $license->status === 1) {
            $license->user?->revoke($license, $by);
        }
    }

    private static function mail(string $to, $mail): void
    {
        try {
            Mail::to($to)->send($mail);
        } catch (\Throwable $th) {
            General::error_message($th, 'OrderService::mail');
        }
    }
}
