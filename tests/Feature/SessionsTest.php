<?php

namespace Tests\Feature;

use App\Models\auth\Users;
use Tests\TestCase;

class SessionsTest extends TestCase
{
    private function device(string $name): array
    {
        return ['device_id' => str_pad($name, 20, '0'), 'secret' => str_pad($name, 32, 's')];
    }

    // A session of its own. Not through auth/login, whose tries are counted across test runs.
    private function signIn(): string
    {
        return Users::where('email', 'ayse@example.com')->first()->createToken('Win32')->plainTextToken;
    }

    private function with(?string $token, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return ($token ? $this->withToken($token) : $this)->postJson("/api/$path", $body);
    }

    protected function setUp(): void
    {
        parent::setUp();
        Users::add('ayse@example.com', 'gizli-sifre', 'Ayşe', 'tr');
    }

    public function test_devices_of_one_account_pair_by_themselves(): void
    {
        [$board, $laptop, $phone] = [$this->signIn(), $this->signIn(), $this->signIn()];
        // The phone alone has no board to show and makes none.
        $this->with($phone, 'pair/info', ['remote' => true] + $this->device('phone'))->assertJsonPath('data.room', null);
        // The laptop had its own code before signing in; it still moves to the account's room.
        $own = $this->with(null, 'pair/create', $this->device('laptop'))->json('data.room.code');
        $room = $this->with($board, 'pair/info', $this->device('board'))->assertJsonPath('data.room.is_owner', true);
        $this->with($laptop, 'pair/info', $this->device('laptop'))->assertJsonPath('data.room.id', $room->json('data.room.id'))
            ->assertJsonPath('data.room.via', 'account')->assertJsonPath('data.room.code', $own)
            ->assertJsonPath('data.room.host.code', $room->json('data.room.code'));
        $this->with($phone, 'pair/info', ['remote' => true] + $this->device('phone'))->assertJsonCount(3, 'data.room.devices');
    }

    public function test_ending_a_session_signs_that_device_out_and_unpairs_it(): void
    {
        [$board, $phone] = [$this->signIn(), $this->signIn()];
        $this->with($board, 'pair/info', $this->device('board'));
        $this->with($phone, 'pair/info', ['remote' => true] + $this->device('phone'))->assertJsonPath('data.room.via', 'account');

        $list = $this->with($board, 'authprivate/sessions')->assertJsonCount(2, 'data.sessions')->json('data.sessions');
        $this->assertSame(1, collect($list)->where('current', true)->count());
        $this->with($board, 'authprivate/end', ['id' => collect($list)->firstWhere('current', true)['id']])->assertJsonPath('message', 'not_found');
        $this->with($board, 'authprivate/end', ['id' => collect($list)->firstWhere('current', false)['id']])->assertJsonCount(1, 'data.sessions');

        $this->with($phone, 'pair/info', ['remote' => true] + $this->device('phone'))->assertJsonPath('relogin', true);
        $this->with($phone, 'profile/info')->assertJsonPath('status', false);
        $this->with($board, 'pair/info', $this->device('board'))->assertJsonCount(1, 'data.room.devices');
    }

    public function test_when_the_first_board_signs_out_another_takes_over(): void
    {
        [$first, $second] = [$this->signIn(), $this->signIn()];
        $this->with($first, 'pair/info', $this->device('first'));
        $room = $this->with($second, 'pair/info', $this->device('second'))->json('data.room.id');
        $this->with($first, 'authprivate/logout')->assertJsonPath('status', true);
        $this->with($second, 'pair/sync', ['since' => 0, 'room' => $room] + $this->device('second'))->assertJsonPath('message', 'not_paired');
        $this->with($second, 'pair/info', $this->device('second'))->assertJsonPath('data.room.is_owner', true);
        $this->with(null, 'pair/info', $this->device('first'))->assertJsonPath('data.room.devices.1', null);
    }

    public function test_leaving_the_account_pairing_lasts_until_the_next_sign_in(): void
    {
        [$board, $phone] = [$this->signIn(), $this->signIn()];
        $this->with($board, 'pair/info', $this->device('board'));
        $this->with($phone, 'pair/info', ['remote' => true] + $this->device('phone'));
        $this->with($phone, 'pair/leave', $this->device('phone'))->assertJsonPath('data.room', null);
        $this->with($phone, 'pair/info', ['remote' => true] + $this->device('phone'))->assertJsonPath('data.room', null);
        $this->with($this->signIn(), 'pair/info', ['remote' => true] + $this->device('phone'))->assertJsonPath('data.room.via', 'account');
        // A device holds one sign-in.
        $this->with($board, 'authprivate/sessions')->assertJsonCount(2, 'data.sessions');
    }
}
