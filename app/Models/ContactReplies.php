<?php

namespace App\Models;

use App\Models\auth\Users;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContactReplies extends Model
{
    protected $table = 'contact_replies';
    public $timestamps = false;

    protected $casts = ['create_date' => 'datetime'];

    protected $fillable = ['message_id', 'user_id', 'body', 'create_date'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(Users::class, 'user_id');
    }
}
