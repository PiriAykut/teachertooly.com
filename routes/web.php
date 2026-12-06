<?php

use App\Http\Controllers\SiteController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// The site: the React app and the pages written for search engines. The API is under /api
// (bootstrap/app.php).
Route::get('sitemap.xml', [SiteController::class, 'sitemap']);
// The landing page is plain Blade: no React. The smartboard is the app, under /board.
Route::get('/', [SiteController::class, 'landing']);
// Old addresses of the two.
Route::get('about', fn (Request $request) => redirect()->to('/' . ($request->getQueryString() ? "?{$request->getQueryString()}" : ''), 301));
Route::get('smartboard', fn (Request $request) => redirect()->to('/board' . ($request->getQueryString() ? "?{$request->getQueryString()}" : ''), 301));
Route::get('tools', [SiteController::class, 'tools'])->name('tools');
Route::get('tools/{slug}', [SiteController::class, 'tools'])->where('slug', '[a-z0-9-]+');

// Every other address opens the app. Unknown API addresses and files stay "not found".
Route::get('{path?}', [SiteController::class, 'app'])->where('path', '(?!(api|build)(/|$))[^.]*');
