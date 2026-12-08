<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Indexes for columns the code filters or sorts by that had none. Foreign keys and the
// per-teacher lookups were already covered.
return new class extends Migration
{
    private const INDEXES = [
        // Admins are looked up for every notice; the admin lists filter and sort by these.
        'users' => [['type_id', 'status'], ['create_date'], ['last_seen_date']],
        // A tool's own figures over a period.
        'usage_logs' => [['tool_code', 'create_date']],
        // The activity page reads each of these by period, newest first.
        'licenses' => [['create_date']],
        'contact_messages' => [['create_date']],
        'contact_replies' => [['create_date']],
        'pair_devices' => [['create_date'], ['user_id']],
        // The daily clean-up of old pairing rooms.
        'pair_rooms' => [['update_date']],
    ];

    public function up(): void
    {
        foreach (self::INDEXES as $name => $indexes) {
            foreach ($indexes as $columns) {
                if (!Schema::hasIndex($name, $columns)) {
                    Schema::table($name, fn (Blueprint $table) => $table->index($columns));
                }
            }
        }
    }

    public function down(): void
    {
        foreach (self::INDEXES as $name => $indexes) {
            foreach ($indexes as $columns) {
                if (Schema::hasIndex($name, $columns)) {
                    Schema::table($name, fn (Blueprint $table) => $table->dropIndex($columns));
                }
            }
        }
    }
};
