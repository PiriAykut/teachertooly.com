<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// One use of something in a tool: a video, a page, a file's name. Name and address are
// encrypted in the database. No file is ever kept here.
class ToolHistory extends Model
{
    protected $table = 'tool_history';
    public $timestamps = false;

    protected $casts = [
        'user_id' => 'int',
        'name' => 'encrypted',
        'link' => 'encrypted',
        'create_date' => 'datetime',
    ];

    protected $fillable = ['user_id', 'uid', 'tool_code', 'kind', 'item', 'name', 'link', 'file_key', 'create_date'];
}
