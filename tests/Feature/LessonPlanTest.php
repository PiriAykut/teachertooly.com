<?php

namespace Tests\Feature;

use App\Models\auth\Users;
use App\Models\PairRooms;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class LessonPlanTest extends TestCase
{
    private const PLAN = ['id' => 'p1', 'name' => 'Kesirler', 'class_id' => 'a1', 'class_name' => '5-A', 'data' => '{"pages":[{"texts":[{"text":"Deneme Öğrenci"}]},{}]}'];

    private function as(?Users $user, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();
        (fn () => $this->terminatingCallbacks = [])->call($this->app);
        $request = $user ? $this->withToken($user->createToken('test')->plainTextToken) : $this->withoutToken();

        return $request->post("/api/$path", $body, ['Accept' => 'application/json']);
    }

    public function test_a_plan_is_saved_renamed_read_and_deleted_by_its_teacher_only(): void
    {
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', '', 'tr');
        $other = Users::add('baska@example.com', 'gizli-sifre', '', 'tr');
        $this->as($teacher, 'lessonplans/save', self::PLAN)->assertJsonPath('data.plan.pages', 2);
        $this->assertStringNotContainsString('Deneme', DB::table('lesson_plans')->value('data'));

        $this->as($teacher, 'lessonplans/save', ['id' => 'p1', 'name' => 'Kesirler 2'])->assertJsonPath('data.plan.name', 'Kesirler 2');
        $this->as($teacher, 'lessonplans/get', ['id' => 'p1'])->assertJsonPath('data.data', self::PLAN['data'])->assertJsonPath('data.plan.class_id', null);
        $this->as($other, 'lessonplans/list')->assertJsonCount(0, 'data.plans');
        $this->as($other, 'lessonplans/get', ['id' => 'p1'])->assertJsonPath('status', false);
        $this->as($other, 'lessonplans/delete', ['id' => 'p1']);
        $this->as($teacher, 'lessonplans/list')->assertJsonCount(1, 'data.plans');

        $this->as($teacher, 'lessonplans/save', ['data' => '{"pages":[]}'] + self::PLAN)->assertJsonPath('status', false);
        $this->as($teacher, 'lessonplans/delete', ['id' => 'p1'])->assertJsonPath('status', true);
        $this->as($teacher, 'lessonplans/list')->assertJsonCount(0, 'data.plans');
    }

    public function test_files_and_a_paired_board(): void
    {
        Storage::fake('local');
        $teacher = Users::add('ogretmen@example.com', 'gizli-sifre', '', 'tr');
        $other = Users::add('baska@example.com', 'gizli-sifre', '', 'tr');
        $name = $this->as($teacher, 'lessonplans/upload', ['file' => UploadedFile::fake()->createWithContent('a.bin', 'resim')])->json('data.file');
        $this->assertSame(hash('sha256', 'resim'), $name);
        $this->assertSame('resim', $this->as($teacher, 'lessonplans/file', ['file' => $name])->streamedContent());
        $this->as($other, 'lessonplans/file', ['file' => $name])->assertJsonPath('status', false);

        $board = ['device_id' => str_repeat('a', 32), 'secret' => str_repeat('a', 64)];
        $phone = ['device_id' => str_repeat('b', 32), 'secret' => str_repeat('b', 64)];
        $code = $this->as(null, 'pair/create', $board)->json('data.room.code');
        $this->as(null, 'pair/lessonplans', $board + ['action' => 'save'] + self::PLAN)->assertJsonPath('status', false);
        $this->as($teacher, 'pair/join', $phone + ['code' => $code, 'manage' => true])->assertJsonPath('status', true);
        $this->as($teacher, 'lessonplans/save', self::PLAN);
        $this->as(null, 'pair/lessonplans', $board + ['action' => 'list'])->assertJsonCount(1, 'data.plans');
        $this->assertSame('resim', $this->as(null, 'pair/lessonplans', $board + ['action' => 'file', 'file' => $name])->streamedContent());

        // Word and Excel files go to the room under their own ending, and stay while the document tool shows them.
        $send = fn (string $as) => $this->as(null, 'pair/upload', $board + ['file' => UploadedFile::fake()->createWithContent($as, "PK\x03\x04 deneme")])->json('data.file');
        $word = $send('file.docx');
        $sheet = $send('file.xlsx');
        $this->assertStringEndsWith('.docx', $word);
        $this->assertStringEndsWith('.xlsx', $sheet);
        $this->assertStringEndsWith('.pptx', $send('file.exe'));
        $this->assertSame("PK\x03\x04 deneme", $this->as(null, 'pair/file', $board + ['file' => $word])->streamedContent());
        // The manager's pairing moved the board into another room: take the one holding the file.
        $path = collect(Storage::disk('local')->allFiles('pair'))->first(fn (string $found) => basename($found) === $word);
        $room = PairRooms::findOrFail((int) basename(dirname($path)));
        $room->states()->forceCreate(['room_id' => $room->id, 'state_key' => 'tool:slides', 'value' => json_encode(['file' => $word]), 'seq' => 1, 'device_id' => 0]);
        foreach (Storage::disk('local')->files($room->folder()) as $path) {
            touch(Storage::disk('local')->path($path), time() - 7200);
        }
        $room->pruneFiles();
        $this->assertSame([$room->folder() . "/$word"], Storage::disk('local')->files($room->folder()));
    }
}
