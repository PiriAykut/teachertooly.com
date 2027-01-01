<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Which modules and tools the admin has switched off, and who switched what, and when.
return new class extends Migration
{
    public function up(): void
    {
        // Only what was ever switched has a row; without one it is on. `target`: "module:lab" or
        // "tool:quiz".
        Schema::create('tool_visibility', function (Blueprint $table) {
            $table->string('target', 80)->primary();
            $table->boolean('enabled');
            $table->dateTime('update_date');
        });
        // Every change, oldest first. Its highest id is the revision devices compare. The admin's
        // address is kept as it was, so a deleted account leaves the record readable.
        Schema::create('tool_visibility_log', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->string('email', 190)->nullable();
            $table->string('target', 80);
            $table->boolean('old_value');
            $table->boolean('new_value');
            $table->dateTime('create_date');
            $table->index('create_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tool_visibility_log');
        Schema::dropIfExists('tool_visibility');
    }
};
