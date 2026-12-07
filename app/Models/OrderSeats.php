<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderSeats extends Model
{
    protected $table = 'order_seats';
    public $timestamps = false;
    protected $guarded = ['id'];
    protected $casts = ['position' => 'int', 'create_date' => 'datetime'];

    public function license(): BelongsTo
    {
        return $this->belongsTo(Licenses::class, 'license_id');
    }

    public function active(): bool
    {
        return $this->license?->status === 1;
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Orders::class, 'order_id');
    }
}
