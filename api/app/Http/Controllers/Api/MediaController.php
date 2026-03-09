<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MediaController extends Controller
{
    public function show(string $type, string $file): StreamedResponse|Response
    {
        if (! in_array($type, ['thumbnails', 'videos'], true)) {
            abort(404);
        }

        if (str_contains($file, '..')) {
            abort(404);
        }

        $path = $type.'/'.$file;
        $disk = (string) config('filesystems.video_disk', 'videos');

        if (! Storage::disk($disk)->exists($path)) {
            abort(404);
        }

        return Storage::disk($disk)->response($path);
    }
}
