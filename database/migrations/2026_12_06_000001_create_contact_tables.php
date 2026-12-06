<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Messages written in the site's contact form, and the answers the admins sent.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contact_messages', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->string('email', 190);
            $table->string('subject', 150);
            $table->text('message');
            $table->string('locale', 8)->default('en');
            $table->string('ip', 45)->nullable();
            $table->string('status', 10)->default('new'); // new, open (read), answered, closed
            $table->dateTime('create_date');
            $table->dateTime('update_date')->nullable();
            $table->index(['status', 'id']);
        });

        Schema::create('contact_replies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('message_id')->constrained('contact_messages')->cascadeOnDelete();
            $table->unsignedBigInteger('user_id')->nullable(); // the admin who answered
            $table->text('body');
            $table->dateTime('create_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_replies');
        Schema::dropIfExists('contact_messages');
    }
};
