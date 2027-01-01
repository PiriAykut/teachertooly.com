<?php

// The API for the browser tests, on the test_ tables only:
//   php -S 127.0.0.1:8377 -t public tests/js/server.php
// (Not `artisan serve`: it does not hand DB_PREFIX on, and .env may point at a live database.)

if (PHP_SAPI !== 'cli-server') {
    exit(1);
}
$file = dirname(__DIR__, 2) . '/public' . rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
if (!str_contains($file, '..') && is_file($file) && !str_ends_with($file, '.php')) {
    return false;
}
// The AI key is a made-up one: the assistant is shown, and nothing could be asked of the real service.
foreach (['DB_PREFIX' => 'test_', 'MAIL_MAILER' => 'array', 'APP_ENV' => 'local', 'ANTHROPIC_API_KEY' => 'test'] as $name => $value) {
    putenv("$name=$value");
    $_ENV[$name] = $_SERVER[$name] = $value;
}

$root = dirname(__DIR__, 2);
if (is_file("$root/bootstrap/cache/config.php")) {
    http_response_code(500);
    exit('The configuration is cached, so the test_ prefix would be ignored.');
}

require "$root/vendor/autoload.php";
$app = require "$root/bootstrap/app.php";
// Checked before the first query of every request.
$app->booted(function () use ($app) {
    $name = $app['config']['database.default'];
    if ($app['config']["database.connections.$name.prefix"] !== 'test_') {
        http_response_code(500);
        exit('Not on the test_ tables.');
    }
    header('X-Test-Tables: test_');
    // Always the built files, also while `npm run dev` is running.
    Illuminate\Support\Facades\Vite::useHotFile(storage_path('framework/no-hot-file'));
});
$app->handleRequest(Illuminate\Http\Request::capture());
