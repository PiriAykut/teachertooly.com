<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Why a licence or a school package was given by hand.
return new class extends Migration
{
    public function up(): void
    {
        foreach (['licenses', 'orders'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->string('note', 500)->nullable();
            });
        }
    }

    public function down(): void
    {
        foreach (['licenses', 'orders'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropColumn('note');
            });
        }
    }
};
