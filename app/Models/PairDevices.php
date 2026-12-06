<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PairDevices extends Model
{
    protected $table = 'pair_devices';
    public $timestamps = false;

    protected $casts = ['room_id' => 'int', 'is_owner' => 'bool', 'status' => 'int', 'last_seen_date' => 'datetime', 'create_date' => 'datetime'];

    protected $fillable = ['room_id', 'device_key', 'secret_hash', 'title', 'is_owner', 'via', 'status', 'last_seen_date', 'create_date', 'user_agent', 'ip'];

    protected $hidden = ['secret_hash', 'user_agent', 'ip'];

    public function room(): BelongsTo
    {
        return $this->belongsTo(PairRooms::class, 'room_id');
    }
}
