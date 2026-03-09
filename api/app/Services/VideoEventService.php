<?php

namespace App\Services;

use App\Models\Video;
use App\Models\VideoEvent;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class VideoEventService
{
    public const EVENT_RESULT_LIMIT = 500;

    private const EARTH_RADIUS_KM = 6371;

    private const EVENT_ASSIGN_RADIUS_KM = 5.0;

    private const EVENT_ASSIGN_TIME_WINDOW_MINUTES = 180;

    public function assignVideoToEvent(Video $video): VideoEvent
    {
        $event = $this->findCandidateEvent($video);

        if (! $event) {
            $event = VideoEvent::query()->create([
                'title' => $video->title,
                'description' => null,
                'center_latitude' => $video->latitude,
                'center_longitude' => $video->longitude,
                'start_time' => $video->created_at,
                'end_time' => $video->created_at,
                'category_id' => $video->category_id,
            ]);
        }

        DB::table('event_videos')->updateOrInsert(
            ['video_id' => $video->id],
            ['event_id' => $event->id],
        );

        $this->refreshEventAggregates($event->id);

        return VideoEvent::query()->findOrFail($event->id);
    }

    public function getEventsInBoundingBox(
        float $minLat,
        float $maxLat,
        float $minLng,
        float $maxLng,
        ?int $categoryId = null,
        ?int $limit = self::EVENT_RESULT_LIMIT,
    ): Collection {
        $query = $this->baseEventSummaryQuery()
            ->whereBetween('e.center_latitude', [$minLat, $maxLat])
            ->whereBetween('e.center_longitude', [$minLng, $maxLng]);

        if ($categoryId !== null) {
            $query->where('e.category_id', $categoryId);
        }

        // Frontend clustering can use this event payload directly without fetching child videos first.
        $query->orderByDesc('e.end_time');

        if ($limit !== null) {
            $query->limit($limit);
        }

        return $query->get();
    }

    public function getEventsNearLocation(float $lat, float $lng, float $radiusKm, ?int $limit = self::EVENT_RESULT_LIMIT): Collection
    {
        $boundingBox = $this->buildBoundingBox($lat, $lng, $radiusKm);
        $distanceSql = $this->distanceSql('e.center_latitude', 'e.center_longitude');

        // Frontend radius tools (map click + slider) should call this endpoint.
        $query = $this->baseEventSummaryQuery()
            ->whereBetween('e.center_latitude', [$boundingBox['min_lat'], $boundingBox['max_lat']])
            ->whereBetween('e.center_longitude', [$boundingBox['min_lng'], $boundingBox['max_lng']])
            ->selectRaw("{$distanceSql} as distance_km", [$lat, $lng, $lat])
            ->having('distance_km', '<=', $radiusKm)
            ->orderBy('distance_km');

        if ($limit !== null) {
            $query->limit($limit);
        }

        return $query->get();
    }

    public function getEventsByCity(string $city, float $radiusKm, ?int $limit = self::EVENT_RESULT_LIMIT): Collection
    {
        $center = $this->resolveCityCenter($city);

        if ($center === null) {
            return collect();
        }

        return $this->getEventsNearLocation($center['latitude'], $center['longitude'], $radiusKm, $limit);
    }

    public function getRecentEvents(?int $minutes = 10): Collection
    {
        // Realtime websocket event streams can reuse this recent-event window.
        $query = $this->baseEventSummaryQuery()
            ->orderByDesc('e.end_time');

        if ($minutes !== null) {
            $query->where('e.end_time', '>=', now()->subMinutes($minutes));
        }

        return $query
            ->limit(self::EVENT_RESULT_LIMIT)
            ->get();
    }

    /**
     * @return array{latitude: float, longitude: float}|null
     */
    public function resolveCityCenter(string $city): ?array
    {
        $center = DB::table('videos')
            ->selectRaw('AVG(latitude) as latitude, AVG(longitude) as longitude')
            ->whereRaw('LOWER(city) = LOWER(?)', [$city])
            ->first();

        if (! $center || $center->latitude === null || $center->longitude === null) {
            return null;
        }

        return [
            'latitude' => (float) $center->latitude,
            'longitude' => (float) $center->longitude,
        ];
    }

    private function findCandidateEvent(Video $video): ?VideoEvent
    {
        $distanceSql = $this->distanceSql('center_latitude', 'center_longitude');

        return VideoEvent::query()
            ->select('video_events.*')
            ->selectRaw("{$distanceSql} as distance_km", [$video->latitude, $video->longitude, $video->latitude])
            ->where('category_id', $video->category_id)
            ->where('end_time', '>=', $video->created_at->copy()->subMinutes(self::EVENT_ASSIGN_TIME_WINDOW_MINUTES))
            ->where('start_time', '<=', $video->created_at->copy()->addMinutes(self::EVENT_ASSIGN_TIME_WINDOW_MINUTES))
            ->having('distance_km', '<=', self::EVENT_ASSIGN_RADIUS_KM)
            ->orderBy('distance_km')
            ->first();
    }

    private function refreshEventAggregates(int $eventId): void
    {
        $stats = DB::table('event_videos as ev')
            ->join('videos as v', 'v.id', '=', 'ev.video_id')
            ->where('ev.event_id', $eventId)
            ->selectRaw('AVG(v.latitude) as center_latitude')
            ->selectRaw('AVG(v.longitude) as center_longitude')
            ->selectRaw('MIN(v.created_at) as start_time')
            ->selectRaw('MAX(v.created_at) as end_time')
            ->first();

        if (! $stats || $stats->start_time === null || $stats->end_time === null) {
            return;
        }

        $firstVideoTitle = DB::table('event_videos as ev')
            ->join('videos as v', 'v.id', '=', 'ev.video_id')
            ->where('ev.event_id', $eventId)
            ->orderBy('v.created_at')
            ->value('v.title');

        $existingTitle = VideoEvent::query()->whereKey($eventId)->value('title');

        VideoEvent::query()->whereKey($eventId)->update([
            'title' => $existingTitle ?: $firstVideoTitle,
            'center_latitude' => $stats->center_latitude,
            'center_longitude' => $stats->center_longitude,
            'start_time' => $stats->start_time,
            'end_time' => $stats->end_time,
        ]);
    }

    private function baseEventSummaryQuery(): Builder
    {
        $videoStatsQuery = DB::table('event_videos as ev')
            ->join('videos as v', 'v.id', '=', 'ev.video_id')
            ->select('ev.event_id')
            ->selectRaw('COUNT(*) as video_count')
            ->selectRaw('MIN(v.created_at) as first_video_time')
            ->groupBy('ev.event_id');

        $voteSummaryQuery = DB::table('event_videos as ev')
            ->leftJoin('votes as vt', 'vt.video_id', '=', 'ev.video_id')
            ->select('ev.event_id')
            ->selectRaw("SUM(CASE WHEN vt.vote_type = 'real' THEN 1 ELSE 0 END) as votes_real")
            ->selectRaw("SUM(CASE WHEN vt.vote_type = 'fake' THEN 1 ELSE 0 END) as votes_fake")
            ->selectRaw("SUM(CASE WHEN vt.vote_type = 'unsure' THEN 1 ELSE 0 END) as votes_unsure")
            ->groupBy('ev.event_id');

        return DB::table('video_events as e')
            ->leftJoinSub($videoStatsQuery, 'video_stats', function ($join): void {
                $join->on('video_stats.event_id', '=', 'e.id');
            })
            ->leftJoinSub($voteSummaryQuery, 'vote_summary', function ($join): void {
                $join->on('vote_summary.event_id', '=', 'e.id');
            })
            // This result shape is intentionally map-friendly for both marker clustering and heatmaps.
            // Cluster engines (Mapbox Supercluster, Leaflet.markercluster) can use center + cluster_key.
            // Heatmaps can use video_count / vote totals as intensity weights without extra round-trips.
            ->select([
                'e.id',
                'e.description',
                'e.center_latitude',
                'e.center_longitude',
                'e.start_time',
                'e.end_time',
                'e.category_id',
                'e.created_at',
            ])
            ->selectRaw("COALESCE(e.title, (SELECT v.title FROM event_videos ev2 JOIN videos v ON v.id = ev2.video_id WHERE ev2.event_id = e.id ORDER BY v.created_at ASC LIMIT 1)) as title")
            ->selectRaw("(SELECT v.id FROM event_videos ev2 JOIN videos v ON v.id = ev2.video_id WHERE ev2.event_id = e.id ORDER BY v.created_at ASC LIMIT 1) as first_video_id")
            ->selectRaw("(SELECT v.description FROM event_videos ev2 JOIN videos v ON v.id = ev2.video_id WHERE ev2.event_id = e.id ORDER BY v.created_at ASC LIMIT 1) as first_video_description")
            ->selectRaw("(SELECT v.thumbnail_path FROM event_videos ev2 JOIN videos v ON v.id = ev2.video_id WHERE ev2.event_id = e.id ORDER BY v.created_at ASC LIMIT 1) as first_thumbnail")
            ->selectRaw("(SELECT v.video_path FROM event_videos ev2 JOIN videos v ON v.id = ev2.video_id WHERE ev2.event_id = e.id ORDER BY v.created_at ASC LIMIT 1) as first_video_path")
            ->selectRaw('COALESCE(video_stats.video_count, 0) as video_count')
            ->selectRaw('COALESCE(vote_summary.votes_real, 0) as votes_real')
            ->selectRaw('COALESCE(vote_summary.votes_fake, 0) as votes_fake')
            ->selectRaw('COALESCE(vote_summary.votes_unsure, 0) as votes_unsure');
    }

    private function distanceSql(string $latitudeColumn, string $longitudeColumn): string
    {
        return sprintf(
            '(%f * ACOS(COS(RADIANS(?)) * COS(RADIANS(%s)) * COS(RADIANS(%s) - RADIANS(?)) + SIN(RADIANS(?)) * SIN(RADIANS(%s))))',
            self::EARTH_RADIUS_KM,
            $latitudeColumn,
            $longitudeColumn,
            $latitudeColumn,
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
