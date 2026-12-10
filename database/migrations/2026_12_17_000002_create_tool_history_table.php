<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // What a signed-in teacher used in the tools: a video's or page's address, a file's name.
    // Never the file itself; that stays on the device.
    public function up(): void
    {
        Schema::create('tool_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('uid', 40); // from the device: a resent entry is kept once
            $table->string('tool_code', 64);
            $table->string('kind', 12);
            $table->string('item', 64); // keyed hash of what was used, to count it as one
            $table->text('name'); // encrypted: a file name may hold a student's name
            $table->text('link')->nullable(); // encrypted
            $table->string('file_key', 64)->nullable(); // the name of the copy on the device
            $table->dateTime('create_date');
            $table->unique(['user_id', 'uid']);
            $table->index(['user_id', 'create_date']);
            $table->index(['user_id', 'item']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tool_history');
    }
};
