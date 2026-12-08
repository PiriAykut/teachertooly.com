<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class PairRooms extends Model
{
    protected $table = 'pair_rooms';
    public $timestamps = false;

    protected $casts = ['seq' => 'int', 'user_id' => 'int', 'create_date' => 'datetime', 'update_date' => 'datetime'];

    protected $fillable = ['code', 'user_id', 'seq', 'create_date', 'update_date'];

    // 8 digits, not used by any other room.
    public static function newCode(): string
    {
        do {
            $code = str_pad((string) random_int(0, 99999999), 8, '0', STR_PAD_LEFT);
        } while (self::where('code', $code)->exists());

        return $code;
    }

    protected static function booted(): void
    {
        static::deleted(fn (self $room) => Storage::disk('local')->deleteDirectory($room->folder()));
    }

    // Where the room's uploaded files are.
    public function folder(): string
    {
        return "pair/{$this->id}";
    }

    public function fileBytes(): int
    {
        $disk = Storage::disk('local');

        return array_sum(array_map(fn (string $path) => $disk->size($path), $disk->files($this->folder())));
    }

    // Drops files nothing on the board names any more. New ones may not be named yet.
    public function pruneFiles(): void
    {
        $disk = Storage::disk('local');
        // A file is named by something on the board, or by the document tool.
        $named = $this->states()->where(fn ($q) => $q->where('state_key', 'like', 'media:%')->orWhereIn('state_key', ['tool:slides', 'tool:word', 'tool:excel', 'tool:pdfviewer']))
            ->get()->pluck('value')->implode(' ');
        foreach ($disk->files($this->folder()) as $path) {
            if (!str_contains($named, basename($path)) && $disk->lastModified($path) < time() - 3600) {
                $disk->delete($path);
            }
        }
    }

    // Rooms gone without a model event (a deleted account) leave their files behind.
    public static function sweepFiles(): void
    {
        $disk = Storage::disk('local');
        foreach ($disk->directories('pair') as $folder) {
            if (!self::whereKey((int) basename($folder))->exists()) {
                $disk->deleteDirectory($folder);
            }
        }
    }

    public function devices(): HasMany
    {
        return $this->hasMany(PairDevices::class, 'room_id');
    }

    public function states(): HasMany
    {
        return $this->hasMany(PairStates::class, 'room_id');
    }
}
