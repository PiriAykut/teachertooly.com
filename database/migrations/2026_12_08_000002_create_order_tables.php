<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Bought packages and, for a school package, the people it was given to.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('number', 16)->unique();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('plan', 12); // pro, corporate
            $table->string('period', 8); // monthly, yearly
            $table->unsignedSmallInteger('seats')->default(1);
            $table->decimal('unit_price', 10, 2);
            $table->decimal('total', 12, 2);
            $table->string('currency', 3);
            $table->unsignedTinyInteger('discount_percent')->default(0);
            $table->string('method', 12); // apple_pay, google_pay, card, transfer
            $table->json('billing');
            $table->string('status', 10)->default('pending'); // pending, approved, rejected, cancelled
            $table->dateTime('start_date')->nullable();
            $table->dateTime('end_date')->nullable();
            // The licence a Pro order gave its buyer.
            $table->unsignedBigInteger('license_id')->nullable();
            $table->unsignedBigInteger('decide_user_id')->nullable();
            $table->dateTime('decide_date')->nullable();
            $table->string('ip', 45)->nullable();
            $table->dateTime('create_date');
            $table->index(['status', 'method']);
        });
        Schema::create('order_seats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->unsignedSmallInteger('position');
            $table->string('email', 190)->index();
            // Empty until there is an account with that address.
            $table->unsignedBigInteger('user_id')->nullable();
            $table->unsignedBigInteger('license_id')->nullable();
            $table->dateTime('create_date');
            $table->unique(['order_id', 'email']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_seats');
        Schema::dropIfExists('orders');
    }
};
