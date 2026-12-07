<?php

namespace App\Code\Repositories;

use App\Code\Services\OrderService;
use App\Code\Services\Payments;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Code\Tools\Settings;
use App\Models\Orders;
use Illuminate\Support\Facades\Validator;

// The panel's orders (approve, reject, cancel) and the ways to pay.
trait AdminOrdersTrait
{
    // {status?, method?, page?}
    public function api_orders(): ResultClass
    {
        try {
            $query = Orders::with(['user:id,email,name', 'members.license'])->orderByDesc('id');
            if ($status = Read::get('status')) {
                $query->where('status', $status);
            }
            if ($method = Read::get('method')) {
                $query->where('method', $method);
            }
            $page = $query->paginate(25, ['*'], 'page', max(1, (int) Read::get('page', 1)));

            return $this->ok([
                'orders' => array_map(fn (Orders $order) => $order->toApi() + [
                    'email' => $order->user?->email,
                    'billing' => $order->billing,
                ], $page->items()),
                'page' => $page->currentPage(),
                'pages' => $page->lastPage(),
                'found' => $page->total(),
                'waiting' => Orders::where('status', 'pending')->count(),
                'transfers' => Orders::where('status', 'pending')->where('method', 'transfer')->count(),
            ]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_orders');
        }
    }

    // {id, action: approve|reject|cancel}
    public function api_order_decide(): ResultClass
    {
        try {
            if (!$order = Orders::with(['user', 'members'])->find((int) Read::get('id', 0))) {
                return $this->fail('not_found');
            }
            $done = match (Read::get('action')) {
                'approve' => OrderService::approve($order, $this->user()->id),
                'reject' => OrderService::reject($order, $this->user()->id),
                'cancel' => OrderService::cancel($order, $this->user()->id),
                default => false,
            };

            return $done ? $this->ok() : $this->fail('not_allowed');
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_order_decide');
        }
    }

    public function api_payments(): ResultClass
    {
        try {
            return $this->ok(['methods' => Payments::enabled(), 'periods' => Payments::periods(), 'bank' => Payments::bank()]);
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_payments');
        }
    }

    // {methods: [], periods?: [], bank_name?, bank_holder?, bank_iban?, bank_swift?, bank_note?}
    public function api_payments_save(): ResultClass
    {
        try {
            $rules = ['methods' => ['present', 'array'], 'periods' => ['sometimes', 'array', 'min:1']];
            foreach (Payments::BANK as $name) {
                $rules[$name] = ['nullable', 'string', 'max:190'];
            }
            if (Validator::make(request()->all(), $rules)->fails()) {
                return $this->fail('bad_request');
            }
            $methods = array_intersect(Payments::METHODS, (array) request()->input('methods'));
            Settings::set('pay_methods', implode(',', $methods) ?: 'none');
            if (request()->has('periods')) {
                if (!$periods = array_intersect(Payments::PERIODS, (array) request()->input('periods'))) {
                    return $this->fail('bad_request');
                }
                Settings::set('pay_periods', implode(',', $periods));
            }
            foreach (Payments::BANK as $name) {
                Settings::set($name, (string) Read::get($name, ''));
            }

            return $this->api_payments();
        } catch (\Throwable $th) {
            return $this->error($th, 'AdminClass->api_payments_save');
        }
    }
}
