<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Which of the end-of-licence mails have gone: 1 a week before, 2 a day before, 3 ended.
return new class extends Migration
{
    public function up(): void
    {
        foreach (['licenses', 'orders'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->unsignedTinyInteger('notice')->default(0);
            });
        }
    }

    public function down(): void
    {
        foreach (['licenses', 'orders'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropColumn('notice');
            });
        }
    }
};
