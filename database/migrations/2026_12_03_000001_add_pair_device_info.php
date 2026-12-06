<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// What a paired device is: its browser and address, shown to the code's owner.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pair_devices', function (Blueprint $table) {
            $table->string('user_agent', 300)->nullable();
            $table->string('ip', 45)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('pair_devices', fn (Blueprint $table) => $table->dropColumn(['user_agent', 'ip']));
    }
};
