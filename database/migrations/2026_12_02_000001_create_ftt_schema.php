<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->unsignedTinyInteger('status')->default(1); // 0 passive, 1 active
            $table->unsignedTinyInteger('type_id')->default(1); // 1 teacher, 2 admin
            $table->string('name', 80)->nullable();
            $table->string('email')->unique();
            $table->string('password');
            $table->string('langcode', 8)->default('en');
            $table->string('plan', 16)->default('free');
            $table->dateTime('pro_until')->nullable();
            $table->dateTime('pro_requested_date')->nullable();
            $table->unsignedInteger('classes_version')->default(0);
            $table->dateTime('last_login_date')->nullable();
            $table->dateTime('approve_date')->nullable();
            $table->dateTime('create_date')->nullable();
            $table->unsignedBigInteger('create_user_id')->nullable();
            $table->string('create_ip', 45)->nullable();
            $table->dateTime('update_date')->nullable();
            $table->unsignedBigInteger('update_user_id')->nullable();
        });

        // Laravel's password broker expects these column names.
        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('key', 64);
            $table->longText('data');
            $table->boolean('encrypted')->default(false);
            $table->unsignedInteger('version')->default(1);
            $table->dateTime('create_date')->nullable();
            $table->dateTime('update_date')->nullable();
            $table->unique(['user_id', 'key']);
        });

        Schema::create('classrooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('uid', 32);
            $table->string('name', 60)->default('');
            $table->unsignedSmallInteger('position')->default(0);
            $table->boolean('is_active')->default(false);
            $table->dateTime('create_date')->nullable();
            $table->unique(['user_id', 'uid']);
        });

        Schema::create('students', function (Blueprint $table) {
            $table->id();
            $table->foreignId('classroom_id')->constrained('classrooms')->cascadeOnDelete();
            $table->text('name'); // encrypted
            $table->unsignedSmallInteger('position')->default(0);
            $table->dateTime('create_date')->nullable();
            $table->index(['classroom_id', 'position']);
        });
    }

    public function down(): void
    {
        foreach (['students', 'classrooms', 'documents', 'password_reset_tokens', 'users'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
