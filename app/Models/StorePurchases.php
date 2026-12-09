<?php

namespace App\Models;

use App\Models\auth\Users;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StorePurchases extends Model
{
    protected $table = 'store_purchases';
    public $timestamps = false;

    protected $casts = [
        'expires_at' => 'datetime',
        'create_date' => 'datetime',
        'update_date' => 'datetime',
    ];

    protected $fillable = ['user_id', 'platform', 'product_id', 'token_hash', 'token', 'state', 'order_id', 'expires_at', 'license_id', 'create_date', 'update_date'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(Users::class, 'user_id');
    }
}
