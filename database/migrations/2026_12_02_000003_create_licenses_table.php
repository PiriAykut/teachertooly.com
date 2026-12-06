<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Every Pro licence ever given, so who had what, from when and from whom can be followed.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('licenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('license_key', 24)->unique();
            $table->string('source', 12); // admin, hook, console
            $table->dateTime('start_date');
            $table->dateTime('end_date')->nullable(); // empty: no end
            $table->unsignedTinyInteger('status')->default(1); // 0 cancelled or replaced
            $table->dateTime('cancel_date')->nullable();
            $table->unsignedBigInteger('cancel_user_id')->nullable();
            $table->unsignedBigInteger('create_user_id')->nullable();
            $table->dateTime('create_date');
            $table->index(['status', 'end_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('licenses');
    }
};
