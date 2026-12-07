<?php

namespace App\Models;

use App\Models\auth\Users;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Orders extends Model
{
    protected $table = 'orders';
    public $timestamps = false;

    protected $casts = [
        'seats' => 'int',
        'unit_price' => 'float',
        'total' => 'float',
        'discount_percent' => 'int',
        'billing' => 'array',
        'start_date' => 'datetime',
        'end_date' => 'datetime',
        'decide_date' => 'datetime',
        'create_date' => 'datetime',
    ];

    protected $guarded = ['id'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(Users::class, 'user_id');
    }

    public function members(): HasMany
    {
        return $this->hasMany(OrderSeats::class, 'order_id')->orderBy('position');
    }

    // Approved and not over yet: its people have Pro.
    public function running(): bool
    {
        return $this->status === 'approved' && ($this->end_date === null || $this->end_date->isFuture());
    }

    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'plan' => $this->plan,
            'period' => $this->period,
            'seats' => $this->seats,
            'unit_price' => $this->unit_price,
            'total' => $this->total,
            'currency' => $this->currency,
            'discount_percent' => $this->discount_percent,
            'method' => $this->method,
            'status' => $this->status,
            'running' => $this->running(),
            'start' => $this->start_date?->toIso8601String(),
            'end' => $this->end_date?->toIso8601String(),
            'created_at' => $this->create_date?->toIso8601String(),
            'members' => $this->plan === 'corporate'
                ? $this->members->map(fn (OrderSeats $seat) => ['email' => $seat->email, 'active' => $seat->active()])->all()
                : [],
        ];
    }
}
