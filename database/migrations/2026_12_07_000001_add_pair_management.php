<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// A device may manage others: each managed one has a row (via "managed") in the manager's
// room, which can be switched off, and remembers the account that connected it.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pair_devices', function (Blueprint $table) {
            $table->boolean('active')->default(true);
            $table->unsignedBigInteger('manager_id')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('pair_devices', fn (Blueprint $table) => $table->dropColumn(['active', 'manager_id']));
    }
};
