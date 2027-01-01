<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Live participation: a teacher's device opens a session, students join with its code and a
// nickname, without an account. All of it is deleted a day after the session ends.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('live_sessions', function (Blueprint $table) {
            $table->id();
            // Emptied when the session ends, so a code is never an old session's.
            $table->string('code', 8)->nullable()->unique();
            $table->string('kind', 20);
            // The teacher's device proves itself as it does when pairing.
            $table->string('host_key', 40);
            $table->string('host_hash', 64);
            $table->json('settings');
            // What the students' screens show now. Never holds an answer key.
            $table->mediumText('view')->nullable();
            $table->unsignedInteger('rev')->default(1);
            // What is being answered now, how many answers one student may give to it, and until when.
            $table->string('round', 40)->nullable();
            $table->unsignedSmallInteger('round_max')->default(1);
            $table->dateTime('round_starts', 3)->nullable();
            $table->dateTime('round_ends', 3)->nullable();
            $table->boolean('locked')->default(false);
            $table->dateTime('create_date');
            $table->dateTime('update_date');
            $table->dateTime('end_date')->nullable();
            $table->index(['host_key', 'kind']);
            $table->index('update_date');
        });
        Schema::create('live_people', function (Blueprint $table) {
            $table->id();
            $table->foreignId('session_id')->constrained('live_sessions')->cascadeOnDelete();
            $table->string('token_hash', 64);
            $table->text('name'); // encrypted
            $table->string('state', 10)->default('in'); // in, waiting, out
            $table->dateTime('last_seen_date');
            $table->dateTime('create_date');
            $table->unique(['session_id', 'token_hash']);
        });
        Schema::create('live_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('session_id')->constrained('live_sessions')->cascadeOnDelete();
            // Empty when the session is anonymous: the teacher is not told who wrote it.
            $table->unsignedBigInteger('person_id')->nullable();
            // Keyed hash of the student and the round: counts a student's answers without naming them.
            $table->string('giver', 64);
            $table->string('round', 40);
            $table->unsignedSmallInteger('number');
            $table->text('value'); // encrypted
            $table->unsignedInteger('took')->nullable(); // milliseconds since the round was opened
            $table->dateTime('create_date', 3);
            $table->unique(['session_id', 'giver', 'number']);
            $table->index(['session_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('live_answers');
        Schema::dropIfExists('live_people');
        Schema::dropIfExists('live_sessions');
    }
};
