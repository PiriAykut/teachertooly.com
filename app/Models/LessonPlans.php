<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

// A lesson plan. Its pictures and files are on disk under plans/<user>/, each named by the
// hash of its contents, so the same file is kept once however many plans use it.
class LessonPlans extends Model
{
    protected $table = 'lesson_plans';
    public $timestamps = false;

    protected $casts = ['user_id' => 'int', 'page_count' => 'int', 'data' => 'encrypted', 'update_date' => 'datetime'];

    protected $fillable = ['user_id', 'uid', 'name', 'class_uid', 'class_name', 'page_count', 'data', 'update_date'];

    public static function folder(int $user): string
    {
        return "plans/$user";
    }

    // Drops files none of the teacher's plans names. New ones may not be named yet.
    public static function prune(int $user, int $older = 3600): void
    {
        $disk = Storage::disk('local');
        $named = self::where('user_id', $user)->get()->pluck('data')->implode(' ');
        foreach ($disk->files(self::folder($user)) as $path) {
            if (!str_contains($named, basename($path)) && $disk->lastModified($path) < time() - $older) {
                $disk->delete($path);
            }
        }
    }

    // Folders of deleted accounts.
    public static function sweepFiles(): void
    {
        $disk = Storage::disk('local');
        foreach ($disk->directories('plans') as $folder) {
            if (!\App\Models\auth\Users::whereKey((int) basename($folder))->exists()) {
                $disk->deleteDirectory($folder);
            }
        }
    }
}
