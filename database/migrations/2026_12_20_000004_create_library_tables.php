<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Materials teachers keep on their account and, if they choose to, share.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('materials', function (Blueprint $table) {
            $table->id();
            $table->string('uid', 24)->unique();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('tool', 64);
            $table->string('title', 120);
            $table->string('description', 500)->nullable();
            $table->string('level', 20)->nullable();
            $table->string('subject', 40)->nullable();
            $table->string('language', 8)->nullable();
            $table->string('author', 80)->nullable();
            $table->mediumText('data');
            // private, link (whoever has its address) or public (in the library, once approved).
            $table->string('visibility', 10)->default('private');
            // none, waiting, approved, rejected
            $table->string('review', 10)->default('none');
            $table->string('review_note', 300)->nullable();
            $table->unsignedInteger('copies')->default(0);
            $table->dateTime('create_date');
            $table->dateTime('update_date');
            $table->index(['user_id', 'update_date']);
            $table->index(['visibility', 'review', 'update_date']);
        });
        Schema::create('material_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('material_id')->constrained('materials')->cascadeOnDelete();
            // Keyed hash of who reported, so one visitor counts once.
            $table->string('reporter', 64);
            $table->string('reason', 300);
            $table->boolean('done')->default(false);
            $table->dateTime('create_date');
            $table->unique(['material_id', 'reporter']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('material_reports');
        Schema::dropIfExists('materials');
    }
};
