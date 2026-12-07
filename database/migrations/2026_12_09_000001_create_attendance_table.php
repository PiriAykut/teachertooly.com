<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // One finished attendance of one class on one day. `class_uid` is the site's own id of
    // the class (class rows are rewritten on every save, so there is no foreign key).
    public function up(): void
    {
        Schema::create('attendance_days', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('class_uid', 32);
            $table->string('class_name', 60)->default('');
            $table->date('day');
            $table->longText('marks'); // encrypted: it holds student names
            $table->dateTime('saved_date')->nullable();
            $table->unique(['user_id', 'class_uid', 'day']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_days');
    }
};
