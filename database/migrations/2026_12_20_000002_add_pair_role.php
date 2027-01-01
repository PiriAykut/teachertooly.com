<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// What a connected device may do: "full", or "view" for a screen that only shows the lesson.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pair_devices', fn (Blueprint $table) => $table->string('role', 10)->default('full'));
    }

    public function down(): void
    {
        Schema::table('pair_devices', fn (Blueprint $table) => $table->dropColumn('role'));
    }
};
