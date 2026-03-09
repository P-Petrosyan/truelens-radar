<?php

namespace App\Contracts;

use Symfony\Component\HttpFoundation\StreamedResponse;

interface VideoStorage
{
    /**
     * @param resource $stream
     */
    public function putStream(string $path, $stream): void;

    public function download(string $path, ?string $name = null): StreamedResponse;

    public function exists(string $path): bool;

    public function url(string $path): ?string;
}
