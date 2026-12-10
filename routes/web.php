<?php

use App\Http\Controllers\SiteController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

// The site: the React app and the pages written for search engines. The API is under /api
// (bootstrap/app.php).
Route::get('sitemap.xml', [SiteController::class, 'sitemap']);
// Deploy webhook: a POST with the secret (header X-Deploy-Token or field "token") runs
// update_project.sh on the server. Without the right secret nothing runs.
Route::match(['get', 'post'], 'noktaupdate', function (Request $request) {
    $secret = (string) config('project.deploy_secret');
    $token = $request->header('X-Deploy-Token') ?? $request->input('token');

    if ($secret === '' || !is_string($token) || !hash_equals($secret, $token)) {
        abort(403, 'Forbidden');
    }

    $output = shell_exec(config('project.deploy_command') . ' 2>&1');
    // The script's output (paths, git and composer details) is kept in the log, not sent out.
    Log::info('noktaupdate deploy', ['output' => $output]);

    return response('OK', 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
})->middleware('throttle:10,1');

// The landing page is plain Blade: no React. The smartboard is the app, under /board.
Route::get('/', [SiteController::class, 'landing']);
// Old addresses of the two.
Route::get('about', fn (Request $request) => redirect()->to('/' . ($request->getQueryString() ? "?{$request->getQueryString()}" : ''), 301));
Route::get('smartboard', fn (Request $request) => redirect()->to('/board' . ($request->getQueryString() ? "?{$request->getQueryString()}" : ''), 301));
Route::get('tools', [SiteController::class, 'tools'])->name('tools');
Route::get('tools/{slug}', [SiteController::class, 'tools'])->where('slug', '[a-z0-9-]+');

// Account deletion, for people without the app at hand; the Play listing links here.
Route::view('delete-account', 'delete-account');

// The documentation of the school package's REST API (routes/api/v1.php), in English or ?lang=tr.
Route::get('api-docs', fn (Request $request) => view('api-docs', ['tr' => $request->query('lang') === 'tr']));

// The admin panel: a page and a bundle of its own, with nothing of the board in it.
Route::get('admin/{path?}', fn () => response()->view('admin')->header('X-Robots-Tag', 'noindex, nofollow'))->where('path', '.*');

// A teacher's profile picture (Users::avatarUrl).
Route::get('avatar/{user}/{name}', function (int $user, string $name) {
    $disk = Storage::disk('local');
    $path = "avatars/$user/$name";
    abort_unless($disk->exists($path), 404);

    return $disk->response($path, null, ['Cache-Control' => 'private, max-age=31536000, immutable', 'X-Content-Type-Options' => 'nosniff']);
})->whereNumber('user')->where('name', '[A-Za-z0-9]{40}');

// Every other address opens the app. Unknown API addresses and files stay "not found".
Route::get('{path?}', [SiteController::class, 'app'])->where('path', '(?!(api|build)(/|$))[^.]*');
