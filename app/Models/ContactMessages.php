<?php

namespace App\Models;

use App\Models\auth\Users;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ContactMessages extends Model
{
    public const STATUSES = ['new', 'open', 'answered', 'closed'];

    protected $table = 'contact_messages';
    public $timestamps = false;

    protected $casts = ['create_date' => 'datetime', 'update_date' => 'datetime'];

    protected $fillable = ['user_id', 'name', 'email', 'subject', 'message', 'locale', 'ip', 'status', 'create_date', 'update_date'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(Users::class, 'user_id');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(ContactReplies::class, 'message_id')->orderBy('id');
    }
}
