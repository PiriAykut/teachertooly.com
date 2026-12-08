<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Lesson plans a teacher prepares ahead: board pages, for one class or for any. Pictures
    // and files are kept on disk and named inside `data` (see App\Models\LessonPlans).
    public function up(): void
    {
        Schema::create('lesson_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('uid', 32);
            $table->string('name', 80);
            $table->string('class_uid', 32)->nullable();
            $table->string('class_name', 60)->default('');
            $table->unsignedSmallInteger('page_count')->default(1);
            $table->longText('data'); // encrypted JSON: it may hold student names
            $table->dateTime('update_date');
            $table->unique(['user_id', 'uid']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lesson_plans');
    }
};
