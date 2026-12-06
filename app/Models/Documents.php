<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Documents extends Model
{
    protected $table = 'documents';
    public $timestamps = false;

    protected $casts = [
        'user_id' => 'int',
        'encrypted' => 'bool',
        'version' => 'int',
        'create_date' => 'datetime',
        'update_date' => 'datetime',
    ];

    protected $fillable = ['user_id', 'key', 'data', 'encrypted', 'version', 'create_date', 'update_date'];

    // The document without its contents, for listings.
    public function summary(): array
    {
        return [
            'key' => $this->key,
            'version' => $this->version,
            'encrypted' => $this->encrypted,
            'bytes' => strlen($this->data),
            'updated_at' => $this->update_date?->toIso8601String(),
        ];
    }

    public function toApi(): array
    {
        return $this->summary() + ['data' => $this->data];
    }
}
