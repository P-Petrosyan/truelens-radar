<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\MapController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\VideoController;
use App\Http\Controllers\Api\VoteController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function (): void {
    Route::post('/register', [AuthController::class, 'register'])->name('api.auth.register');
    Route::post('/login', [AuthController::class, 'login'])->name('api.auth.login');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('/logout', [AuthController::class, 'logout'])->name('api.auth.logout');
    });
});

Route::get('/videos', [VideoController::class, 'index'])->name('api.videos.index');
Route::get('/media/{type}/{file}', [MediaController::class, 'show'])
    ->where('type', 'thumbnails|videos')
    ->where('file', '.*')
    ->name('api.media.show');
Route::get('/videos/map', [MapController::class, 'viewport'])->name('api.videos.map');
Route::get('/videos/near', [MapController::class, 'near'])->name('api.videos.near');
Route::get('/videos/city', [MapController::class, 'city'])->name('api.videos.city');
Route::get('/videos/live', [MapController::class, 'live'])->name('api.videos.live');
Route::get('/videos/{id}', [VideoController::class, 'show'])
    ->whereNumber('id')
    ->name('api.videos.show');
Route::get('/videos/{id}/download', [VideoController::class, 'download'])
    ->whereNumber('id')
    ->name('api.videos.download');

Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/videos/upload', [VideoController::class, 'upload'])->name('api.videos.upload');
    Route::post('/videos/{id}/vote', [VoteController::class, 'store'])
        ->whereNumber('id')
        ->name('api.videos.vote');
    Route::post('/videos/{id}/comment', [CommentController::class, 'store'])
        ->whereNumber('id')
        ->name('api.videos.comment');
    Route::post('/videos/{id}/report', [ReportController::class, 'store'])
        ->whereNumber('id')
        ->name('api.videos.report');
});
