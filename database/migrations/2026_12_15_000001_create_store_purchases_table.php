<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Subscriptions bought in a store (Google Play): which account holds which purchase token and
// the licence it gave. Play tells about renewals and endings, and this is where they land.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_purchases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('platform', 12); // play
            $table->string('product_id', 100)->nullable();
            // The token is long and secret: it is found by its hash.
            $table->char('token_hash', 64)->unique();
            $table->text('token');
            $table->string('state', 40)->nullable();
            $table->string('order_id', 60)->nullable();
            $table->dateTime('expires_at')->nullable();
            $table->unsignedBigInteger('license_id')->nullable();
            $table->dateTime('create_date');
            $table->dateTime('update_date')->nullable();
            $table->index(['user_id', 'platform']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_purchases');
    }
};
