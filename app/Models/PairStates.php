<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PairStates extends Model
{
    protected $table = 'pair_states';
    public $timestamps = false;

    // The shared screen can hold students' names: encrypted in the database.
    protected $casts = ['value' => 'encrypted', 'seq' => 'int', 'room_id' => 'int', 'device_id' => 'int'];

    protected $fillable = ['room_id', 'state_key', 'value', 'seq', 'device_id'];
}
