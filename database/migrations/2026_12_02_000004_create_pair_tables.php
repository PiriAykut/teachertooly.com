<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Paired devices: a room has an 8 digit code, its devices, and the shared screen as
// key/value pairs. `seq` grows with every change, so a device asks only for what is new.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pair_rooms', function (Blueprint $table) {
            $table->id();
            $table->string('code', 8)->unique();
            $table->foreignId('user_id')->nullable()->unique()->constrained('users')->cascadeOnDelete();
            $table->unsignedBigInteger('seq')->default(0);
            $table->dateTime('create_date');
            $table->dateTime('update_date');
        });

        Schema::create('pair_devices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained('pair_rooms')->cascadeOnDelete();
            $table->string('device_key', 40);
            $table->string('secret_hash', 64);
            $table->string('title', 60)->nullable();
            $table->boolean('is_owner')->default(false);
            $table->string('via', 8)->default('code'); // code or account
            $table->unsignedTinyInteger('status')->default(1); // 0 removed
            $table->dateTime('last_seen_date');
            $table->dateTime('create_date');
            $table->unique(['room_id', 'device_key']);
            $table->index(['device_key', 'status']);
        });

        Schema::create('pair_states', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained('pair_rooms')->cascadeOnDelete();
            $table->string('state_key', 80);
            $table->mediumText('value')->nullable(); // encrypted JSON; empty: removed
            $table->unsignedBigInteger('seq');
            $table->unsignedBigInteger('device_id');
            $table->unique(['room_id', 'state_key']);
            $table->index(['room_id', 'seq']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pair_states');
        Schema::dropIfExists('pair_devices');
        Schema::dropIfExists('pair_rooms');
    }
};
