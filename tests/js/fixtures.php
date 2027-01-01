<?php

// What tests/js/pair.e2e.mjs needs, on the test_ tables only: a room with three devices and an
// admin. `php tests/js/fixtures.php make` prints them; `… drop <room id> <user id>` takes them away.

foreach (['DB_PREFIX' => 'test_', 'MAIL_MAILER' => 'array'] as $name => $value) {
    putenv("$name=$value");
    $_ENV[$name] = $_SERVER[$name] = $value;
}
$root = dirname(__DIR__, 2);
if (is_file("$root/bootstrap/cache/config.php")) {
    exit("The configuration is cached, so the test_ prefix would be ignored.\n");
}
require "$root/vendor/autoload.php";
$app = require "$root/bootstrap/app.php";
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
if (config('database.connections.' . config('database.default') . '.prefix') !== 'test_') {
    exit("Not on the test_ tables.\n");
}

use App\Models\auth\Users;
use App\Models\PairDevices;
use App\Models\PairRooms;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

if (($argv[1] ?? '') === 'drop') {
    [$room, $user] = [(int) $argv[2], (int) $argv[3]];
    DB::table('pair_states')->where('room_id', $room)->delete();
    PairDevices::where('room_id', $room)->delete();
    PairRooms::where('id', $room)->delete();
    DB::table('tool_visibility_log')->where('user_id', $user)->delete();
    DB::table('personal_access_tokens')->where('tokenable_id', $user)->delete();
    Users::where('id', $user)->where('email', 'like', 'e2e-%@example.com')->delete();
    exit("ok\n");
}

$admin = Users::add('e2e-' . Str::lower(Str::random(8)) . '@example.com', Str::random(24), '', 'tr');
$admin->type_id = Users::TYPE_ADMIN;
$admin->save();
$device = fn () => ['device_id' => bin2hex(random_bytes(16)), 'secret' => bin2hex(random_bytes(32))];
$make = function (array $who) use ($app) {
    $request = Illuminate\Http\Request::create('/api/pair/create', 'POST', $who, [], [], ['HTTP_ACCEPT' => 'application/json']);

    return json_decode($app->make(Illuminate\Contracts\Http\Kernel::class)->handle($request)->getContent(), true);
};
$owner = $device();
$room = $make($owner)['data']['room']['id'];
$others = [$device(), $device()];
foreach ($others as $other) {
    PairDevices::create(['room_id' => $room, 'device_key' => $other['device_id'], 'secret_hash' => hash('sha256', $other['secret']), 'is_owner' => false, 'via' => 'code', 'status' => 1, 'active' => true, 'last_seen_date' => now(), 'create_date' => now()]);
}
echo json_encode(['room' => $room, 'owner' => $owner, 'screen' => $others[0], 'phone' => $others[1], 'user' => $admin->id, 'token' => $admin->createToken('e2e', [Users::PANEL])->plainTextToken]), "\n";
