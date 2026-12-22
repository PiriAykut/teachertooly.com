<?php

namespace App\Code\Services;

use Illuminate\Support\Facades\DB;

// The prices in force on a day. A price holds from its start day until a later one starts;
// a discount only from its first to its last day. The day is the visitor's own.
// The pages work out what is shown with the same two rules as final() and unit().
class Pricing
{
    public const CURRENCY = 'USD';
    public const PLANS = ['pro', 'corporate'];
    // The school package's fewest users: what it is until the admin says, and the least they may say.
    public const MIN_USERS = 5;
    public const LOWEST_MIN_USERS = 3;

    // Used until the admin enters a price.
    public const DEFAULTS = [
        'pro' => ['monthly' => 3.99, 'yearly' => 29],
        // Per user and year. `upto` is a step's last number of users; the last step has none.
        'corporate' => ['min_users' => self::MIN_USERS, 'max_users' => 50, 'tiers' => [
            ['upto' => 5, 'price' => 25], ['upto' => 15, 'price' => 20], ['upto' => 30, 'price' => 15], ['upto' => null, 'price' => 12],
        ]],
    ];

    public static function today(): string
    {
        return now(ClientTime::zone())->toDateString();
    }

    // The price of a plan on a day, and the day it started (null: the built-in one).
    public static function price(string $plan, string $day): array
    {
        $row = DB::table('plan_prices')->where('plan', $plan)->where('start_date', '<=', $day)->orderByDesc('start_date')->first();

        $data = $row ? self::filled($plan, json_decode($row->data, true)) : self::DEFAULTS[$plan];

        return ['id' => $row?->id, 'start_date' => $row?->start_date, 'data' => $data];
    }

    // A price saved before there was a fewest number of users gets one that fits it.
    public static function filled(string $plan, array $data): array
    {
        if ($plan === 'corporate') {
            $data['min_users'] ??= max(self::LOWEST_MIN_USERS, min(self::MIN_USERS, $data['max_users']));
            $data['max_users'] = max($data['max_users'], $data['min_users']);
        }

        return $data;
    }

    // The largest discount running on that day for the plan; discounts are not added up.
    public static function discount(string $plan, string $day): ?object
    {
        return DB::table('discounts')->whereIn('plan', ['all', $plan])->where('start_date', '<=', $day)->where('end_date', '>=', $day)
            ->orderByDesc('percent')->orderByDesc('end_date')->first();
    }

    // What every visitor may know.
    public static function shown(?string $day = null): array
    {
        $day ??= self::today();
        $result = ['currency' => self::CURRENCY, 'periods' => Payments::periods(), 'closed' => Plan::notice()];
        foreach (self::PLANS as $plan) {
            $discount = self::discount($plan, $day);
            $result[$plan] = self::price($plan, $day)['data'] + ['discount' => $discount ? ['percent' => (int) $discount->percent, 'until' => $discount->end_date] : null];
        }

        return $result;
    }

    public static function final(float $price, ?array $discount): float
    {
        return round($price * (100 - ($discount['percent'] ?? 0)) / 100, 2);
    }

    // The unit price of the step that number of users falls in.
    public static function unit(array $tiers, int $users): float
    {
        foreach ($tiers as $tier) {
            if ($tier['upto'] === null || $users <= $tier['upto']) {
                return (float) $tier['price'];
            }
        }

        return (float) end($tiers)['price'];
    }

    public static function format(float $amount, string $locale): string
    {
        $digits = $amount == floor($amount) ? 0 : 2;
        if (!class_exists(\NumberFormatter::class)) {
            return '$' . number_format($amount, $digits);
        }
        $format = new \NumberFormatter($locale, \NumberFormatter::CURRENCY);
        $format->setAttribute(\NumberFormatter::MIN_FRACTION_DIGITS, $digits);
        $format->setAttribute(\NumberFormatter::MAX_FRACTION_DIGITS, $digits);

        return $format->formatCurrency($amount, self::CURRENCY);
    }
}
