<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Who is using a paired device and what it is called, shown to the other side of the pairing.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pair_devices', function (Blueprint $table) {
            $table->string('device_name', 60)->nullable();
            $table->unsignedBigInteger('user_id')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('pair_devices', fn (Blueprint $table) => $table->dropColumn(['device_name', 'user_id']));
    }
};
