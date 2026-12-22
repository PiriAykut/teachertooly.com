<?php

namespace App\Code\Repositories;

use App\Code\Services\Plan;
use App\Code\Services\Pricing;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

// The admin's price lists (each from a start day) and discounts (between two days).
trait AdminPricingTrait
{
    public function api_pricing(): ResultClass
    {
        try {
            return $this->pricing();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_pricing');
        }
    }

    private function pricing(): ResultClass
    {
        $today = Pricing::today();
        $current = [];
        foreach (Pricing::PLANS as $plan) {
            $current[$plan] = Pricing::price($plan, $today);
        }
        $prices = DB::table('plan_prices')->orderByDesc('start_date')->get()->map(fn (object $row) => [
            'id' => $row->id,
            'plan' => $row->plan,
            'start_date' => $row->start_date,
            'data' => Pricing::filled($row->plan, json_decode($row->data, true)),
            'state' => $row->id === $current[$row->plan]['id'] ? 'active' : ($row->start_date > $today ? 'upcoming' : 'past'),
        ]);
        $discounts = DB::table('discounts')->orderByDesc('start_date')->orderByDesc('id')->get()->map(fn (object $row) => [
            'id' => $row->id,
            'name' => $row->name,
            'percent' => (int) $row->percent,
            'plan' => $row->plan,
            'start_date' => $row->start_date,
            'end_date' => $row->end_date,
            'state' => $row->start_date > $today ? 'upcoming' : ($row->end_date < $today ? 'past' : 'active'),
        ]);

        return $this->ok(['closing' => Plan::closing(), 'today' => $today, 'current' => $current, 'prices' => $prices, 'discounts' => $discounts]);
    }

    // {closed, until?, show_date?}: takes every package off the site, or puts them back.
    public function api_plans_close(): ResultClass
    {
        try {
            $validator = Validator::make(request()->all(), [
                'closed' => ['required', 'boolean'],
                'until' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:' . Pricing::today()],
                'show_date' => ['nullable', 'boolean'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            if (request()->boolean('closed')) {
                Plan::close(request()->input('until') ?: null, request()->boolean('show_date'));
            } else {
                Plan::open();
            }

            return $this->pricing();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_plans_close');
        }
    }

    // {plan, start_date, monthly, yearly} or {plan, start_date, min_users, max_users, tiers: [{upto, price}]}.
    // A price already starting that day is replaced.
    public function api_price_save(): ResultClass
    {
        try {
            $plan = (string) Read::get('plan', '');
            $money = ['required', 'numeric', 'min:0.01', 'max:100000'];
            $rules = ['start_date' => ['required', 'date_format:Y-m-d']] + match ($plan) {
                'pro' => ['monthly' => $money, 'yearly' => $money],
                'corporate' => [
                    'min_users' => ['required', 'integer', 'min:' . Pricing::LOWEST_MIN_USERS, 'max:1000'],
                    'max_users' => ['required', 'integer', 'gte:min_users', 'max:1000'],
                    'tiers' => ['required', 'array', 'min:1', 'max:20'],
                    'tiers.*.upto' => ['nullable', 'integer', 'min:1', 'max:1000'],
                    'tiers.*.price' => $money,
                ],
                default => ['plan' => ['required', 'in:pro,corporate']],
            };
            $validator = Validator::make(request()->all(), $rules);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $input = $validator->validated();
            if ($plan === 'pro') {
                $data = ['monthly' => round($input['monthly'], 2), 'yearly' => round($input['yearly'], 2)];
            } else {
                $tiers = [];
                $last = 0;
                $count = count($input['tiers']);
                foreach (array_values(request()->input('tiers')) as $i => $tier) {
                    // Every step but the last ends at a number higher than the one before.
                    $upto = $i === $count - 1 ? null : (int) ($tier['upto'] ?? 0);
                    if ($upto !== null && $upto <= $last) {
                        return $this->fail('bad_tiers');
                    }
                    $last = $upto ?? $last;
                    $tiers[] = ['upto' => $upto, 'price' => round((float) $tier['price'], 2)];
                }
                $data = ['min_users' => (int) $input['min_users'], 'max_users' => (int) $input['max_users'], 'tiers' => $tiers];
            }
            DB::table('plan_prices')->updateOrInsert(
                ['plan' => $plan, 'start_date' => $input['start_date']],
                ['data' => json_encode($data), 'create_user_id' => $this->user()->id, 'create_date' => now()],
            );

            return $this->pricing();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_price_save');
        }
    }

    public function api_price_delete(): ResultClass
    {
        try {
            DB::table('plan_prices')->where('id', (int) Read::get('id', 0))->delete();

            return $this->pricing();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_price_delete');
        }
    }

    // {id?, name, percent, plan: all|pro|corporate, start_date, end_date}
    public function api_discount_save(): ResultClass
    {
        try {
            $validator = Validator::make(request()->all(), [
                'name' => ['required', 'string', 'max:80'],
                'percent' => ['required', 'integer', 'min:1', 'max:99'],
                'plan' => ['required', 'in:all,pro,corporate'],
                'start_date' => ['required', 'date_format:Y-m-d'],
                'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $values = $validator->validated();
            if ($id = (int) Read::get('id', 0)) {
                DB::table('discounts')->where('id', $id)->update($values);
            } else {
                DB::table('discounts')->insert($values + ['create_user_id' => $this->user()->id, 'create_date' => now()]);
            }

            return $this->pricing();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_discount_save');
        }
    }

    public function api_discount_delete(): ResultClass
    {
        try {
            DB::table('discounts')->where('id', (int) Read::get('id', 0))->delete();

            return $this->pricing();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_discount_delete');
        }
    }
}
