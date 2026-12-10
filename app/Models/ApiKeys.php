<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use App\Models\auth\Users;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// A key of the REST API. It belongs to the buyer of a school package, not to one order, so a
// renewed package keeps working with the same key.
class ApiKeys extends Model
{
    protected $table = 'api_keys';
    public $timestamps = false;
    protected $guarded = ['id'];
    protected $hidden = ['key_hash'];
    protected $casts = ['user_id' => 'int', 'last_used_date' => 'datetime', 'create_date' => 'datetime'];

    // The new row and the key itself, which cannot be read back later.
    public static function make(int $userId, string $name): array
    {
        $key = 'ttk_' . Str::random(40);
        $row = self::create([
            'user_id' => $userId,
            'name' => $name,
            'prefix' => substr($key, 0, 10),
            'key_hash' => self::hash($key),
            'create_date' => now(),
        ]);

        return [$row, $key];
    }

    public static function hash(string $key): string
    {
        return hash('sha256', $key);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(Users::class, 'user_id');
    }

    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'prefix' => $this->prefix,
            'created_at' => $this->create_date?->toIso8601String(),
            'last_used_at' => $this->last_used_date?->toIso8601String(),
        ];
    }
}
