<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// A day's fish food of one of a teacher's classes: [{name, food}].
// Student names are encrypted in the database.
class AquariumDays extends Model
{
    protected $table = 'aquarium_days';
    public $timestamps = false;

    protected $casts = [
        'user_id' => 'int',
        'foods' => 'encrypted:array',
        'saved_date' => 'datetime',
    ];

    protected $fillable = ['user_id', 'class_uid', 'class_name', 'day', 'foods', 'saved_date'];
}
