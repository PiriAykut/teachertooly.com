<?php

namespace App\Code\Repositories;

use App\Code\Services\OrderService;
use App\Code\Services\Payments;
use App\Code\Services\Plan;
use App\Code\Services\Pricing;
use App\Code\Services\School;
use App\Code\Tools\General;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\ApiKeys;
use App\Models\Orders;
use Illuminate\Support\Facades\Validator;

// Buying a package and, for a school, saying who gets it. Signed-in teachers only.
class OrdersClass extends Base
{
    private const MOST_KEYS = 5;

    // {plan, period?, seats?}: today's price, the ways to pay and the billing details last used.
    public function api_quote(): ResultClass
    {
        try {
            if (Plan::closed()) {
                return $this->fail('plans_closed');
            }
            if (!$quote = $this->wanted(true)) {
                return $this->fail('bad_request');
            }
            $last = Orders::where('user_id', $this->user()->id)->orderByDesc('id')->first();

            return $this->ok([
                'quote' => $quote,
                'methods' => Payments::enabled(),
                'periods' => $quote['plan'] === 'pro' ? Payments::periods() : ['yearly'],
                'bank' => Payments::bank(),
                'billing' => $last?->billing,
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'OrdersClass->api_quote');
        }
    }

    // {plan, period?, seats?, method, billing: {name, country, line1, line2?, postal, district, city?, company?, tax_office?, tax_number?}}
    public function api_create(): ResultClass
    {
        try {
            if (Plan::closed()) {
                return $this->fail('plans_closed');
            }
            if (!$quote = $this->wanted()) {
                return $this->fail('bad_request');
            }
            $method = (string) Read::get('method', '');
            if (!in_array($method, Payments::enabled(), true)) {
                return $this->fail('bad_method');
            }
            $text = fn (int $max, bool $required = true) => [$required ? 'required' : 'nullable', 'string', "max:$max"];
            $validator = Validator::make((array) request()->input('billing'), [
                'name' => $text(120), 'country' => ['required', 'string', 'regex:/^[A-Z]{2}$/'], 'line1' => $text(190), 'line2' => $text(190, false),
                'postal' => $text(20), 'district' => $text(80), 'city' => $text(80, false),
                'company' => $text(150, false), 'tax_office' => $text(80, false), 'tax_number' => $text(30, false),
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_billing');
            }
            // A few unanswered orders are enough; more is a mistake or a robot.
            if (Orders::where('user_id', $this->user()->id)->where('status', 'pending')->count() >= 5) {
                return $this->fail('too_many_pending');
            }
            $order = OrderService::create($this->user(), $quote, $method, array_filter($validator->validated()));

            return $this->ok(['order' => $order->toApi(), 'bank' => Payments::bank()]);
        } catch (\Throwable $th) {
            return $this->error($th, 'OrdersClass->api_create');
        }
    }

    public function api_mine(): ResultClass
    {
        try {
            return $this->mine();
        } catch (\Throwable $th) {
            return $this->error($th, 'OrdersClass->api_mine');
        }
    }

    // {id}: the buyer takes back an order nobody has decided yet.
    public function api_withdraw(): ResultClass
    {
        try {
            $order = $this->order();
            if (!$order || $order->status !== 'pending') {
                return $this->fail('not_found');
            }
            $order->update(['status' => 'cancelled', 'decide_user_id' => $this->user()->id, 'decide_date' => now()]);

            return $this->mine();
        } catch (\Throwable $th) {
            return $this->error($th, 'OrdersClass->api_withdraw');
        }
    }

    // {id, emails: [], locale?}: the whole list of a running school package.
    public function api_members(): ResultClass
    {
        try {
            $order = $this->order();
            if (!$order || $order->plan !== 'corporate' || !$order->running()) {
                return $this->fail('not_found');
            }
            $emails = [];
            foreach ((array) request()->input('emails') as $email) {
                $email = mb_strtolower(trim(is_string($email) ? $email : ''));
                if ($email === '') {
                    continue;
                }
                if (!General::MailControl($email) || mb_strlen($email) > 190) {
                    return $this->fail('bad_email', ['email' => $email]);
                }
                $emails[$email] = $email;
            }
            if (count($emails) > $order->seats) {
                return $this->fail('too_many_members');
            }
            OrderService::members($order, array_values($emails), (string) Read::get('locale', $this->user()->langcode));

            return $this->mine();
        } catch (\Throwable $th) {
            return $this->error($th, 'OrdersClass->api_members');
        }
    }

    // The REST API keys of a school package's buyer, and whether a package is running.
    public function api_keys(): ResultClass
    {
        try {
            return $this->keys();
        } catch (\Throwable $th) {
            return $this->error($th, 'OrdersClass->api_keys');
        }
    }

    // {name}: a new key. It is in this answer only; later nobody can read it.
    public function api_key_add(): ResultClass
    {
        try {
            if (School::orders($this->user())->isEmpty()) {
                return $this->fail('no_package');
            }
            $name = trim((string) Read::get('name', ''));
            if ($name === '' || mb_strlen($name) > 60) {
                return $this->fail('bad_request');
            }
            if (ApiKeys::where('user_id', $this->user()->id)->count() >= self::MOST_KEYS) {
                return $this->fail('too_many');
            }
            [, $key] = ApiKeys::make($this->user()->id, $name);

            return $this->keys(['key' => $key]);
        } catch (\Throwable $th) {
            return $this->error($th, 'OrdersClass->api_key_add');
        }
    }

    // {id}: the key stops working at once. Allowed without a running package too.
    public function api_key_delete(): ResultClass
    {
        try {
            if (!ApiKeys::where('user_id', $this->user()->id)->where('id', (int) Read::get('id', 0))->delete()) {
                return $this->fail('not_found');
            }

            return $this->keys();
        } catch (\Throwable $th) {
            return $this->error($th, 'OrdersClass->api_key_delete');
        }
    }

    private function keys(array $more = []): ResultClass
    {
        $keys = ApiKeys::where('user_id', $this->user()->id)->orderBy('id')->get();

        return $this->ok($more + [
            'keys' => $keys->map->toApi()->all(),
            'max' => self::MOST_KEYS,
            'package' => School::orders($this->user())->isNotEmpty(),
        ]);
    }

    // For a price, a number of users outside the package's limits is brought inside them
    // (an old link, a limit changed since); an order with such a number is refused.
    private function wanted(bool $fit = false): ?array
    {
        $plan = (string) Read::get('plan', '');
        $period = (string) Read::get('period', 'yearly');
        if (!in_array($plan, ['pro', 'corporate'], true) || !in_array($period, ['monthly', 'yearly'], true)) {
            return null;
        }

        // A period that is closed is refused for an order; for a price an open one is taken.
        if ($plan === 'pro' && !in_array($period, Payments::periods(), true)) {
            if (!$fit) {
                return null;
            }
            $period = Payments::periods()[0];
        }
        $seats = (int) Read::get('seats', 1);
        if ($fit && $plan === 'corporate') {
            $limits = Pricing::price($plan, Pricing::today())['data'];
            $seats = max($limits['min_users'], min($limits['max_users'], $seats));
        }

        return OrderService::quote($plan, $period, $seats);
    }

    private function order(): ?Orders
    {
        return Orders::where('user_id', $this->user()->id)->find((int) Read::get('id', 0));
    }

    private function mine(): ResultClass
    {
        $orders = Orders::with('members.license')->where('user_id', $this->user()->id)->orderByDesc('id')->limit(20)->get();

        // The account too: a buyer who adds their own address gets Pro right away.
        return $this->ok(['orders' => $orders->map->toApi()->all(), 'bank' => Payments::bank(), 'user' => $this->user()->fresh()->toApi()]);
    }
}
