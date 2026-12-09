<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// The badges given in one of a teacher's classes on one day: [{name, badge, count}].
// Student names are encrypted in the database.
class BadgeDays extends Model
{
    protected $table = 'badge_days';
    public $timestamps = false;

    protected $casts = [
        'user_id' => 'int',
        'awards' => 'encrypted:array',
        'saved_date' => 'datetime',
    ];

    protected $fillable = ['user_id', 'class_uid', 'class_name', 'day', 'awards', 'saved_date'];
}
