<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Map\CityVideosRequest;
use App\Http\Requests\Map\LiveVideosRequest;
use App\Http\Requests\Map\MapViewportRequest;
use App\Http\Requests\Map\NearVideosRequest;
use App\Services\VideoEventService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;

class MapController extends Controller
{
    public function __construct(private readonly VideoEventService $videoEventService)
    {
    }

    public function viewport(MapViewportRequest $request): JsonResponse
    {
        $attributes = $request->validated();
        $limit = $this->resolveLimit($attributes);
        $includeClusterKey = $this->resolveIncludeClusterKey($attributes);
        $zoom = $this->resolveZoom($attributes);

        $events = $this->videoEventService->getEventsInBoundingBox(
            (float) $attributes['min_lat'],
            (float) $attributes['max_lat'],
            (float) $attributes['min_lng'],
            (float) $attributes['max_lng'],
            isset($attributes['category']) ? (int) $attributes['category'] : null,
            $limit,
        );

        // For frontend maps (Mapbox/Leaflet/React map libs):
        // - use `cluster_key` as a stable pre-bucket key,
        // - use votes/video count for heatmap intensity,
        // - use GeoJSON geometry directly for marker rendering.
        return response()->json([
            'type' => 'FeatureCollection',
            'features' => $events->map(function (object $event) use ($includeClusterKey, $zoom): array {
                $avgLat = (float) $event->center_latitude;
                $avgLng = (float) $event->center_longitude;

                return [
                    'type' => 'Feature',
                    'properties' => $this->buildEventPayload($event, $avgLat, $avgLng, $includeClusterKey, $zoom),
                    'geometry' => [
                        'type' => 'Point',
                        'coordinates' => [$avgLng, $avgLat],
                    ],
                ];
            })->values()->all(),
            'meta' => [
                'returned_count' => $events->count(),
                'limit' => $limit,
                'all' => $limit === null,
                'zoom' => $zoom,
            ],
        ]);
    }

    public function near(NearVideosRequest $request): JsonResponse
    {
        $attributes = $request->validated();
        $limit = $this->resolveLimit($attributes);
        $includeClusterKey = $this->resolveIncludeClusterKey($attributes);
        $zoom = $this->resolveZoom($attributes);

        $events = $this->videoEventService->getEventsNearLocation(
            (float) $attributes['lat'],
            (float) $attributes['lng'],
            (float) $attributes['radius_km'],
            $limit,
        );

        return response()->json([
            'data' => $this->formatEventRows($events, true, $includeClusterKey, $zoom),
            'meta' => [
                'limit' => $limit,
                'all' => $limit === null,
                'sorted_by' => 'distance_km',
                'zoom' => $zoom,
            ],
        ]);
    }

    public function city(CityVideosRequest $request): JsonResponse
    {
        $attributes = $request->validated();
        $radiusKm = (float) $attributes['radius_km'];
        $limit = $this->resolveLimit($attributes);
        $includeClusterKey = $this->resolveIncludeClusterKey($attributes);
        $zoom = $this->resolveZoom($attributes);

        $source = 'city_lookup';

        if (isset($attributes['lat'], $attributes['lng'])) {
            // Frontend city search should pass geocoded city center coords when available.
            $center = [
                'latitude' => (float) $attributes['lat'],
                'longitude' => (float) $attributes['lng'],
            ];
            $source = 'provided_coordinates';

            $events = $this->videoEventService->getEventsNearLocation(
                $center['latitude'],
                $center['longitude'],
                $radiusKm,
                $limit,
            );
        } else {
            $center = $this->videoEventService->resolveCityCenter($attributes['city']);

            if ($center === null) {
                return response()->json([
                    'message' => 'City center not found from current dataset.',
                    'data' => [],
                ], 404);
            }

            $events = $this->videoEventService->getEventsByCity($attributes['city'], $radiusKm, $limit);
        }

        return response()->json([
            'data' => $this->formatEventRows($events, true, $includeClusterKey, $zoom),
            'meta' => [
                'city' => $attributes['city'],
                'radius_km' => $radiusKm,
                'center' => $center,
                'source' => $source,
                'limit' => $limit,
                'all' => $limit === null,
                'zoom' => $zoom,
            ],
        ]);
    }

    public function live(LiveVideosRequest $request): JsonResponse
    {
        $attributes = $request->validated();
        $all = filter_var($attributes['all'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $minutes = $all ? null : (int) ($attributes['minutes'] ?? 10);
        $events = $this->videoEventService->getRecentEvents($minutes);

        return response()->json([
            'data' => $this->formatEventRows($events, false, true, 8),
            'meta' => [
                'window_minutes' => $minutes,
                'all' => $all,
                'limit' => VideoEventService::EVENT_RESULT_LIMIT,
            ],
        ]);
    }

    private function normalizeThumbnail(string $thumbnailPath): ?string
    {
        return $this->normalizeMediaPath($thumbnailPath, 'thumbnails');
    }

    private function normalizeVideo(string $videoPath): ?string
    {
        return $this->normalizeMediaPath($videoPath, 'videos');
    }

    private function normalizeMediaPath(string $path, string $type): ?string
    {
        if ($path === '') {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        $normalizedPath = ltrim($path, '/');

        if (str_starts_with($normalizedPath, 'storage/')) {
            $normalizedPath = ltrim(substr($normalizedPath, strlen('storage/')), '/');
        }

        if (str_starts_with($normalizedPath, $type.'/')) {
            $file = ltrim(substr($normalizedPath, strlen($type.'/')), '/');

            return route('api.media.show', ['type' => $type, 'file' => $file]);
        }

        return route('api.media.show', ['type' => $type, 'file' => $normalizedPath]);
    }

    private function formatEventRows(Collection $rows, bool $includeDistance, bool $includeClusterKey, int $zoom): array
    {
        return $rows->map(function (object $event) use ($includeDistance, $includeClusterKey, $zoom): array {
            $avgLat = (float) $event->center_latitude;
            $avgLng = (float) $event->center_longitude;

            $payload = $this->buildEventPayload($event, $avgLat, $avgLng, $includeClusterKey, $zoom);

            if ($includeDistance && isset($event->distance_km)) {
                $payload['distance_km'] = round((float) $event->distance_km, 3);
            }

            return $payload;
        })->values()->all();
    }

    private function buildEventPayload(object $event, float $avgLat, float $avgLng, bool $includeClusterKey, int $zoom): array
    {
        $payload = [
            'event_id' => (int) $event->id,
            'id' => (int) $event->id,
            'title' => $event->title,
            'description' => $event->description ?: $event->first_video_description,
            'category_id' => isset($event->category_id) ? (int) $event->category_id : null,
            'first_video_id' => isset($event->first_video_id) ? (int) $event->first_video_id : null,
            'first_video_thumbnail' => $this->normalizeThumbnail((string) $event->first_thumbnail),
            'thumbnail' => $this->normalizeThumbnail((string) $event->first_thumbnail),
            'first_video_url' => $this->normalizeVideo((string) ($event->first_video_path ?? '')),
            'number_of_videos_in_event' => (int) $event->video_count,
            'video_count' => (int) $event->video_count,
            'average_latitude' => $avgLat,
            'average_longitude' => $avgLng,
            'location' => [
                'latitude' => $avgLat,
                'longitude' => $avgLng,
            ],
            'votes_summary' => [
                'real' => (int) $event->votes_real,
                'fake' => (int) $event->votes_fake,
                'unsure' => (int) $event->votes_unsure,
            ],
            'votes_real' => (int) $event->votes_real,
            'votes_fake' => (int) $event->votes_fake,
            'votes_unsure' => (int) $event->votes_unsure,
            'start_time' => (string) $event->start_time,
            'end_time' => (string) $event->end_time,
            'created_at' => (string) $event->created_at,
        ];

        if ($includeClusterKey) {
            $payload['cluster_key'] = $this->generateClusterKey($avgLat, $avgLng, $zoom);
        }

        return $payload;
    }

    /**
     * Generates deterministic frontend grouping keys; map UI can replace with zoom-aware clustering libs.
     */
    private function generateClusterKey(float $latitude, float $longitude, int $zoom): string
    {
        $precision = match (true) {
            $zoom >= 16 => 4,
            $zoom >= 13 => 3,
            $zoom >= 10 => 2,
            $zoom >= 7 => 1,
            default => 0,
        };

        return sprintf(
            '%d:%s:%s',
            $zoom,
            number_format(round($latitude, $precision), $precision, '.', ''),
            number_format(round($longitude, $precision), $precision, '.', ''),
        );
    }

    /**
     * @param array<string, mixed> $attributes
     */
    private function resolveLimit(array $attributes): ?int
    {
        $all = filter_var($attributes['all'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if ($all) {
            return null;
        }

        return (int) ($attributes['limit'] ?? VideoEventService::EVENT_RESULT_LIMIT);
    }

    /**
     * @param array<string, mixed> $attributes
     */
    private function resolveIncludeClusterKey(array $attributes): bool
    {
        $result = filter_var($attributes['include_cluster_key'] ?? true, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

        return $result !== false;
    }

    /**
     * @param array<string, mixed> $attributes
     */
    private function resolveZoom(array $attributes): int
    {
        return (int) ($attributes['zoom'] ?? 8);
    }
}
