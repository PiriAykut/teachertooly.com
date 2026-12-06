<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// The tools of the site, and one row for every time one of them is used.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tools', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name', 120);
            $table->string('category', 60)->nullable();
            $table->string('description', 500)->nullable();
            $table->unsignedTinyInteger('status')->default(1); // 0 passive, 1 active
            $table->boolean('auto_created')->default(false);
            $table->dateTime('create_date')->nullable();
            $table->dateTime('update_date')->nullable();
        });

        Schema::create('usage_logs', function (Blueprint $table) {
            $table->id();
            $table->string('uid', 40)->unique(); // from the device: a resent event is kept once
            $table->string('tool_code', 64);
            $table->string('event', 16);
            $table->unsignedInteger('duration')->nullable(); // seconds
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->string('visitor_id', 40);
            $table->string('session_id', 40);
            $table->string('ip', 45)->nullable();
            $table->string('country_code', 2)->nullable();
            $table->string('region', 80)->nullable();
            $table->string('city', 80)->nullable();
            $table->string('geo_source', 12)->nullable(); // header, database, timezone
            $table->string('timezone', 64)->nullable();
            $table->string('langcode', 8)->nullable();
            $table->string('device', 12)->nullable();
            $table->string('browser', 24)->nullable();
            $table->string('os', 24)->nullable();
            $table->string('screen', 12)->nullable();
            $table->string('referrer', 120)->nullable();
            $table->dateTime('create_date');
            $table->index(['create_date', 'tool_code']);
            $table->index(['visitor_id', 'create_date']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('country_code', 2)->nullable();
            $table->string('city', 80)->nullable();
            $table->string('last_ip', 45)->nullable();
            $table->dateTime('last_seen_date')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['country_code', 'city', 'last_ip', 'last_seen_date']);
        });
        Schema::dropIfExists('usage_logs');
        Schema::dropIfExists('tools');
    }
};
