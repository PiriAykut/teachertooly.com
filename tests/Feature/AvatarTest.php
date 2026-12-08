<?php

namespace Tests\Feature;

use App\Models\auth\Users;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AvatarTest extends TestCase
{
    public function test_a_profile_picture_is_set_replaced_and_removed(): void
    {
        Storage::fake('local');
        $user = Users::add('resim@example.com', 'gizli-sifre', '', 'tr');
        $this->withToken($user->createToken('test')->plainTextToken);
        $send = fn (UploadedFile $file) => $this->post('/api/profile/avatar', ['file' => $file], ['Accept' => 'application/json']);

        $send(UploadedFile::fake()->create('x.pdf', 10, 'application/pdf'))->assertJsonPath('status', false);
        $first = $send(UploadedFile::fake()->image('a.jpg', 320, 320))->json('data.user.avatar');
        $this->get($first)->assertOk();
        $second = $send(UploadedFile::fake()->image('b.png', 100, 100))->json('data.user.avatar');
        $this->assertNotSame($first, $second);
        $this->get($first)->assertNotFound();

        $this->post('/api/profile/avatar_delete', [], ['Accept' => 'application/json'])->assertJsonPath('data.user.avatar', null);
        $this->get($second)->assertNotFound();
    }
}
