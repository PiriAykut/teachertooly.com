<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// The keys a school package's owner makes for the REST API (/api/v1). Only a key's hash is
// kept; the key itself is shown once, when it is made.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('api_keys', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 60);
            $table->string('prefix', 12); // the key's first characters, to tell keys apart
            $table->char('key_hash', 64)->unique();
            $table->dateTime('last_used_date')->nullable();
            $table->dateTime('create_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('api_keys');
    }
};
