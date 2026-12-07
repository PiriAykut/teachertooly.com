<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// A day's attendance of one of a teacher's classes: [{name, mark}] where mark is
// p (present), a (absent) or l (late). Student names are encrypted in the database.
class AttendanceDays extends Model
{
    protected $table = 'attendance_days';
    public $timestamps = false;

    protected $casts = [
        'user_id' => 'int',
        'marks' => 'encrypted:array',
        'saved_date' => 'datetime',
    ];

    protected $fillable = ['user_id', 'class_uid', 'class_name', 'day', 'marks', 'saved_date'];
}
