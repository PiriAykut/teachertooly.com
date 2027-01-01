<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PairDevices extends Model
{
    protected $table = 'pair_devices';
    public $timestamps = false;

    protected $casts = ['room_id' => 'int', 'is_owner' => 'bool', 'status' => 'int', 'active' => 'bool', 'manager_id' => 'int', 'last_seen_date' => 'datetime', 'create_date' => 'datetime'];

    protected $fillable = ['room_id', 'device_key', 'secret_hash', 'title', 'is_owner', 'via', 'status', 'last_seen_date', 'create_date', 'user_agent', 'ip', 'active', 'manager_id', 'device_name', 'user_id', 'role'];

    protected $hidden = ['secret_hash', 'user_agent', 'ip', 'device_name', 'user_id'];

    // A screen that only shows the lesson: it sends nothing and is not sent what is the teacher's.
    public function views(): bool
    {
        return !$this->is_owner && $this->role === 'view';
    }

    // Every place of one device: its own room (it owns that code) and the rooms it is in.
    public static function of(string $key, string $hash)
    {
        return self::with('room')->where('device_key', $key)->where('secret_hash', $hash)->where('status', 1);
    }

    // The room a device shows now: its manager's, else one it joined, else its own.
    public static function current(string $key, string $hash): ?self
    {
        $rows = self::of($key, $hash)->get();

        return $rows->first(fn (self $row) => $row->via === 'managed' && $row->active)
            ?? $rows->first(fn (self $row) => !$row->is_owner && $row->via !== 'managed')
            ?? $rows->firstWhere('is_owner', true);
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(PairRooms::class, 'room_id');
    }
}
