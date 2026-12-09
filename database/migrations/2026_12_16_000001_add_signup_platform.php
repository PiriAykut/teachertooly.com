<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Where an account was made: web, android, ios, or admin (added in the panel).
return new class extends Migration
{
    public function up(): void
    {
        // Each step is skipped when it is already there: add_missing_indexes made the
        // create_date index first, and MySQL cannot undo a half-made change.
        if (!Schema::hasColumn('users', 'signup_platform')) {
            Schema::table('users', fn (Blueprint $table) => $table->string('signup_platform', 12)->nullable());
        }
        if (!Schema::hasIndex('users', ['create_date'])) {
            Schema::table('users', fn (Blueprint $table) => $table->index('create_date'));
        }
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['create_date']);
            $table->dropColumn('signup_platform');
        });
    }
};
