<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class VideoGeoService
{
    public const MAP_RESULT_LIMIT = 500;

    private const EARTH_RADIUS_KM = 6371;

    // Coordinates queried here are already precision-adjusted at upload time
    // (exact / approximate / city), so map calculations respect uploader privacy settings.

    public function getVideosInBoundingBox(
        float $minLat,
        float $maxLat,
        float $minLng,
        float $maxLng,
        ?int $categoryId = null,
    ): Collection {
        $query = $this->baseMapFieldsQuery()
            ->whereBetween('v.latitude', [$minLat, $maxLat])
            ->whereBetween('v.longitude', [$minLng, $maxLng]);

        if ($categoryId !== null) {
            $query->where('v.category_id', $categoryId);
        }

        // Future map marker clustering and heatmaps should consume this lightweight payload.
        return $query
            ->orderByDesc('v.created_at')
            ->limit(self::MAP_RESULT_LIMIT)
            ->get();
    }

    public function getVideosNearLocation(float $lat, float $lng, float $radiusKm): Collection
    {
        $boundingBox = $this->buildBoundingBox($lat, $lng, $radiusKm);
        $distanceSql = $this->distanceSql();

        return $this->baseMapFieldsQuery()
            ->whereBetween('v.latitude', [$boundingBox['min_lat'], $boundingBox['max_lat']])
            ->whereBetween('v.longitude', [$boundingBox['min_lng'], $boundingBox['max_lng']])
            ->selectRaw("{$distanceSql} as distance_km", [$lat, $lng, $lat])
            ->having('distance_km', '<=', $radiusKm)
            ->orderBy('distance_km')
            ->limit(self::MAP_RESULT_LIMIT)
            ->get();
    }

    public function getVideosByCity(string $city, float $radiusKm): Collection
    {
        $cityCenter = $this->resolveCityCenter($city);

        if ($cityCenter === null) {
            return collect();
        }

        return $this->getVideosNearLocation($cityCenter['latitude'], $cityCenter['longitude'], $radiusKm);
    }

    public function getRecentVideos(int $minutes): Collection
    {
        // Future realtime websocket fan-out can reuse this query window for "new marker" pushes.
        return DB::table('videos as v')
            ->select([
                'v.id',
                'v.title',
                'v.thumbnail_path as thumbnail',
                'v.country',
                'v.city',
                'v.latitude',
                'v.longitude',
                'v.created_at',
            ])
            ->where('v.created_at', '>=', now()->subMinutes($minutes))
            ->orderByDesc('v.created_at')
            ->get();
    }

    /**
     * @return array{latitude: float, longitude: float}|null
     */
    public function resolveCityCenter(string $city): ?array
    {
        $cityCenter = DB::table('videos')
            ->selectRaw('AVG(latitude) as latitude, AVG(longitude) as longitude')
            ->whereRaw('LOWER(city) = LOWER(?)', [$city])
            ->first();

        if (! $cityCenter || $cityCenter->latitude === null || $cityCenter->longitude === null) {
            return null;
        }

        return [
            'latitude' => (float) $cityCenter->latitude,
            'longitude' => (float) $cityCenter->longitude,
        ];
    }

    private function baseMapFieldsQuery(): Builder
    {
        $voteSummaryQuery = DB::table('votes')
            ->select('video_id')
            ->selectRaw("SUM(CASE WHEN vote_type = 'real' THEN 1 ELSE 0 END) as votes_real")
            ->selectRaw("SUM(CASE WHEN vote_type = 'fake' THEN 1 ELSE 0 END) as votes_fake")
            ->selectRaw("SUM(CASE WHEN vote_type = 'unsure' THEN 1 ELSE 0 END) as votes_unsure")
            ->groupBy('video_id');

        // Keep this query lean for map performance; trending layers can join extra aggregates later.
        return DB::table('videos as v')
            ->leftJoinSub($voteSummaryQuery, 'vote_summary', function ($join): void {
                $join->on('vote_summary.video_id', '=', 'v.id');
            })
            ->select([
                'v.id',
                'v.title',
                'v.thumbnail_path as thumbnail',
                'v.latitude',
                'v.longitude',
                'v.created_at',
            ])
            ->selectRaw('COALESCE(vote_summary.votes_real, 0) as votes_real')
            ->selectRaw('COALESCE(vote_summary.votes_fake, 0) as votes_fake')
            ->selectRaw('COALESCE(vote_summary.votes_unsure, 0) as votes_unsure');
    }

    private function distanceSql(): string
    {
        return sprintf(
            '(%f * ACOS(COS(RADIANS(?)) * COS(RADIANS(v.latitude)) * COS(RADIANS(v.longitude) - RADIANS(?)) + SIN(RADIANS(?)) * SIN(RADIANS(v.latitude))))',
            self::EARTH_RADIUS_KM,
        );
    }

    /**
     * @return array{min_lat: float, max_lat: float, min_lng: float, max_lng: float}
     */
    private function buildBoundingBox(float $lat, float $lng, float $radiusKm): array
    {
        $kmPerDegreeLatitude = 111.045;
        $latDelta = $radiusKm / $kmPerDegreeLatitude;

        $cosLatitude = cos(deg2rad($lat));
        $kmPerDegreeLongitude = max($kmPerDegreeLatitude * $cosLatitude, 0.00001);
        $lngDelta = $radiusKm / $kmPerDegreeLongitude;

        return [
            'min_lat' => max(-90.0, $lat - $latDelta),
            'max_lat' => min(90.0, $lat + $latDelta),
            'min_lng' => max(-180.0, $lng - $lngDelta),
            'max_lng' => min(180.0, $lng + $lngDelta),
        ];
    }
}
