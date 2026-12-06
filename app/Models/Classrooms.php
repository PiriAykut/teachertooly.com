<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

// One of a teacher's classes. `uid` is the id the site uses for it.
class Classrooms extends Model
{
    protected $table = 'classrooms';
    public $timestamps = false;

    protected $casts = [
        'user_id' => 'int',
        'position' => 'int',
        'is_active' => 'bool',
        'create_date' => 'datetime',
    ];

    protected $fillable = ['user_id', 'uid', 'name', 'position', 'is_active', 'create_date'];

    public function students(): HasMany
    {
        return $this->hasMany(Students::class, 'classroom_id')->orderBy('position');
    }
}
