<?php

namespace App\Code\Services;

use App\Models\auth\Users;
use App\Models\Orders;
use App\Models\OrderSeats;
use Illuminate\Support\Collection;

// A buyer's school package: whether one is running, and the teachers in it.
class School
{
    // The ids of the buyer's school orders that are approved and not over.
    public static function orders(Users $owner): Collection
    {
        return Orders::where('user_id', $owner->id)->where('plan', 'corporate')->where('status', 'approved')
            ->where(fn ($q) => $q->whereNull('end_date')->orWhere('end_date', '>', now()))
            ->pluck('id');
    }

    // The accounts holding a place in them right now. An address taken off the list, or one
    // that has not signed up yet, is not among them.
    public static function teachers(Users $owner): Collection
    {
        $ids = OrderSeats::whereIn('order_id', self::orders($owner))->whereNotNull('user_id')
            ->whereHas('license', fn ($q) => $q->where('status', 1))
            ->pluck('user_id');

        return Users::whereIn('id', $ids)->where('status', Users::STATUS_ACTIVE)->orderBy('id')->get();
    }
}
