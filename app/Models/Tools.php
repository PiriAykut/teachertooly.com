<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Tools extends Model
{
    protected $table = 'tools';
    public $timestamps = false;

    protected $casts = [
        'status' => 'int',
        'auto_created' => 'bool',
        'create_date' => 'datetime',
        'update_date' => 'datetime',
    ];

    protected $fillable = ['code', 'name', 'category', 'description', 'status', 'auto_created', 'create_date', 'update_date'];

    public const CODE = '/^[a-z0-9][a-z0-9._-]{0,63}$/D';
}
