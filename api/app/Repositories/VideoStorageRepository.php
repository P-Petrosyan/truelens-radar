<?php

namespace App\Repositories;

use App\Contracts\VideoStorage;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class VideoStorageRepository implements VideoStorage
{
    private string $disk;

    public function __construct()
    {
        $this->disk = (string) config('filesystems.video_disk', 'videos');
    }

    /**
     * @param resource $stream
     */
    public function putStream(string $path, $stream): void
    {
        if (! Storage::disk($this->disk)->writeStream($path, $stream)) {
            throw new RuntimeException('Unable to write file to configured storage disk.');
        }
    }

    public function download(string $path, ?string $name = null): StreamedResponse
    {
        return Storage::disk($this->disk)->download($path, $name ?? basename($path));
    }

    public function exists(string $path): bool
    {
        return Storage::disk($this->disk)->exists($path);
    }

    public function url(string $path): ?string
    {
        try {
            return Storage::disk($this->disk)->url($path);
        } catch (Throwable) {
            return null;
        }
    }
}
