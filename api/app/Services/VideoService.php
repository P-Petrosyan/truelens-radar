<?php

namespace App\Services;

use App\Contracts\VideoStorage;
use App\Models\Video;
use App\Repositories\VideoRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\Process\Process;

class VideoService
{
    private string $ffmpegBinary;

    public function __construct(
        private readonly VideoRepository $videos,
        private readonly VideoStorage $videoStorage,
        private readonly VideoGeoService $videoGeoService,
        private readonly VideoEventService $videoEventService,
    ) {
        $this->ffmpegBinary = env('FFMPEG_BIN', 'ffmpeg');
    }

    public function feed(array $filters): LengthAwarePaginator
    {
        $perPage = (int) ($filters['per_page'] ?? 15);

        return $this->videos->feed($filters, $perPage);
    }

    public function upload(array $attributes): Video
    {
        /** @var UploadedFile $uploadedVideo */
        $uploadedVideo = $attributes['video'];

        $uuid = (string) Str::uuid();
        $inputRelativePath = $uploadedVideo->storeAs('tmp/raw', $uuid.'_raw.mp4', 'local');

        if ($inputRelativePath === false) {
            throw new RuntimeException('Unable to store uploaded video to local temporary storage.');
        }

        $processedRelativePath = 'tmp/processed/'.$uuid.'.mp4';
        $thumbnailRelativePath = 'tmp/processed/'.$uuid.'.jpg';

        Storage::disk('local')->makeDirectory('tmp/processed');

        $inputPath = Storage::disk('local')->path($inputRelativePath);
        $processedPath = Storage::disk('local')->path($processedRelativePath);
        $thumbnailPath = Storage::disk('local')->path($thumbnailRelativePath);

        $videoStream = null;
        $thumbnailStream = null;

        try {
            $this->sanitizeVideo($inputPath, $processedPath);
            $this->generateThumbnail($processedPath, $thumbnailPath);

            $locationPrecision = (string) ($attributes['location_precision'] ?? 'exact');
            $resolvedCoordinates = $this->resolveStoredCoordinates($attributes, $locationPrecision);

            $finalVideoPath = 'videos/'.$uuid.'.mp4';
            $finalThumbnailPath = 'thumbnails/'.$uuid.'.jpg';

            $videoStream = fopen($processedPath, 'rb');
            $thumbnailStream = fopen($thumbnailPath, 'rb');

            if (! is_resource($videoStream) || ! is_resource($thumbnailStream)) {
                throw new RuntimeException('Unable to open processed media streams for storage.');
            }

            $this->videoStorage->putStream($finalVideoPath, $videoStream);
            $this->videoStorage->putStream($finalThumbnailPath, $thumbnailStream);

            $video = $this->videos->create([
                'title' => $attributes['title'],
                'description' => $attributes['description'] ?? null,
                'video_path' => $finalVideoPath,
                'thumbnail_path' => $finalThumbnailPath,
                'latitude' => $resolvedCoordinates['latitude'],
                'longitude' => $resolvedCoordinates['longitude'],
                'location_precision' => $locationPrecision,
                'country' => $attributes['country'],
                'city' => $attributes['city'] ?? null,
                'category_id' => $attributes['category_id'],
            ]);

            // Group videos into map events as soon as upload completes.
            $this->videoEventService->assignVideoToEvent($video);

            return $video;
        } finally {
            if (is_resource($videoStream)) {
                fclose($videoStream);
            }

            if (is_resource($thumbnailStream)) {
                fclose($thumbnailStream);
            }

            Storage::disk('local')->delete([
                $inputRelativePath,
                $processedRelativePath,
                $thumbnailRelativePath,
            ]);
        }
    }

    public function show(int $videoId): Video
    {
        $video = $this->videos->findForShowOrFail($videoId);
        $this->videos->incrementViews($video);
        $video->views++;

        return $video;
    }

    public function download(int $videoId): StreamedResponse
    {
        $video = $this->videos->findByIdOrFail($videoId);

        if (! $this->videoStorage->exists($video->video_path)) {
            throw new RuntimeException('Requested video file was not found in storage.');
        }

        $this->videos->incrementDownloads($video);

        return $this->videoStorage->download(
            $video->video_path,
            'openwitness-video-'.$video->id.'.mp4',
        );
    }

    private function sanitizeVideo(string $inputPath, string $outputPath): void
    {
        $this->runFfmpeg([
            $this->ffmpegBinary,
            '-y',
            '-i',
            $inputPath,
            '-map_metadata',
            '-1',
            '-movflags',
            '+faststart',
            '-c:v',
            'libx264',
            '-preset',
            'veryfast',
            '-crf',
            '23',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            $outputPath,
        ], 'Video sanitization failed. Ensure ffmpeg is installed and available.');
    }

    private function generateThumbnail(string $inputPath, string $thumbnailPath): void
    {
        $this->runFfmpeg([
            $this->ffmpegBinary,
            '-y',
            '-i',
            $inputPath,
            '-ss',
            '00:00:01.000',
            '-vframes',
            '1',
            '-q:v',
            '2',
            $thumbnailPath,
        ], 'Thumbnail generation failed.');
    }

    /**
     * @param array<int, string> $command
     */
    private function runFfmpeg(array $command, string $errorMessage): void
    {
        $process = new Process($command);
        $process->setTimeout(300);
        $process->run();

        if (! $process->isSuccessful()) {
            throw new RuntimeException($errorMessage.' '.$process->getErrorOutput());
        }
    }

    /**
     * @param array<string, mixed> $attributes
     * @return array{latitude: float, longitude: float}
     */
    private function resolveStoredCoordinates(array $attributes, string $locationPrecision): array
    {
        $latitude = (float) $attributes['latitude'];
        $longitude = (float) $attributes['longitude'];

        if ($locationPrecision === 'approximate') {
            return $this->applyApproximateOffset($latitude, $longitude, 0.5);
        }

        if ($locationPrecision === 'city') {
            if (isset($attributes['city_center_latitude'], $attributes['city_center_longitude'])) {
                return [
                    'latitude' => (float) $attributes['city_center_latitude'],
                    'longitude' => (float) $attributes['city_center_longitude'],
                ];
            }

            if (! empty($attributes['city'])) {
                $cityCenter = $this->videoGeoService->resolveCityCenter((string) $attributes['city']);
                if ($cityCenter !== null) {
                    return $cityCenter;
                }
            }
        }

        return [
            'latitude' => $latitude,
            'longitude' => $longitude,
        ];
    }

    /**
     * Randomly offset coordinates inside a privacy radius while preserving a usable map area.
     *
     * @return array{latitude: float, longitude: float}
     */
    private function applyApproximateOffset(float $latitude, float $longitude, float $maxRadiusKm): array
    {
        $earthRadiusKm = 6371.0;
        $distanceKm = mt_rand(0, (int) ($maxRadiusKm * 1000)) / 1000;
        $bearingRad = deg2rad(mt_rand(0, 35999) / 100);

        $latRad = deg2rad($latitude);
        $lngRad = deg2rad($longitude);
        $distanceRad = $distanceKm / $earthRadiusKm;

        $newLatRad = asin(
            sin($latRad) * cos($distanceRad) +
            cos($latRad) * sin($distanceRad) * cos($bearingRad),
        );

        $newLngRad = $lngRad + atan2(
            sin($bearingRad) * sin($distanceRad) * cos($latRad),
            cos($distanceRad) - sin($latRad) * sin($newLatRad),
        );

        $newLatitude = rad2deg($newLatRad);
        $newLongitude = rad2deg($newLngRad);

        $normalizedLongitude = fmod(($newLongitude + 540.0), 360.0) - 180.0;

        return [
            'latitude' => max(-90.0, min(90.0, $newLatitude)),
            'longitude' => max(-180.0, min(180.0, $normalizedLongitude)),
        ];
    }
}
