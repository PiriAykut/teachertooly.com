<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// What the plans cost, by the day a price starts, and discounts that run between two days.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plan_prices', function (Blueprint $table) {
            $table->id();
            $table->string('plan', 12); // pro, corporate
            $table->date('start_date');
            $table->json('data');
            $table->unsignedBigInteger('create_user_id')->nullable();
            $table->dateTime('create_date');
            $table->unique(['plan', 'start_date']);
        });
        Schema::create('discounts', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->unsignedTinyInteger('percent');
            $table->string('plan', 12); // all, pro, corporate
            $table->date('start_date');
            $table->date('end_date'); // its last day
            $table->unsignedBigInteger('create_user_id')->nullable();
            $table->dateTime('create_date');
            $table->index(['end_date', 'start_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('plan_prices');
        Schema::dropIfExists('discounts');
    }
};
