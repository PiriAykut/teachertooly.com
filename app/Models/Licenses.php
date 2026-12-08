<?php

namespace App\Models;

use App\Models\auth\Users;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Licenses extends Model
{
    protected $table = 'licenses';
    public $timestamps = false;

    protected $casts = [
        'status' => 'int',
        'start_date' => 'datetime',
        'end_date' => 'datetime',
        'cancel_date' => 'datetime',
        'create_date' => 'datetime',
    ];

    protected $fillable = ['user_id', 'license_key', 'source', 'start_date', 'end_date', 'status', 'create_user_id', 'create_date', 'note'];

    // Licences ending within this many days are "expiring".
    public const EXPIRING_DAYS = 30;

    public static function newKey(): string
    {
        return 'FTT-' . implode('-', str_split(strtoupper(Str::random(12)), 4));
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(Users::class, 'user_id');
    }

    // cancelled, expired, expiring or active
    public function state(): string
    {
        if ($this->status !== 1) {
            return 'cancelled';
        }
        if ($this->end_date === null) {
            return 'active';
        }
        if ($this->end_date->isPast()) {
            return 'expired';
        }

        return $this->end_date->lt(now()->addDays(self::EXPIRING_DAYS)) ? 'expiring' : 'active';
    }

    // The same rules as state(), for a query.
    public static function inState($query, string $state)
    {
        $soon = now()->addDays(self::EXPIRING_DAYS);

        return match ($state) {
            'cancelled' => $query->where('status', '!=', 1),
            'expired' => $query->where('status', 1)->where('end_date', '<=', now()),
            'expiring' => $query->where('status', 1)->where('end_date', '>', now())->where('end_date', '<', $soon),
            'active' => $query->where('status', 1)->where(fn ($q) => $q->whereNull('end_date')->orWhere('end_date', '>=', $soon)),
            default => $query,
        };
    }
}
