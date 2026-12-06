<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// A student in one of a teacher's classes. The name is encrypted in the database.
class Students extends Model
{
    protected $table = 'students';
    public $timestamps = false;

    protected $casts = [
        'classroom_id' => 'int',
        'name' => 'encrypted',
        'position' => 'int',
        'create_date' => 'datetime',
    ];

    protected $fillable = ['classroom_id', 'name', 'position', 'create_date'];
}
