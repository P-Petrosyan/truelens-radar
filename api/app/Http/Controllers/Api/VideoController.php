<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Video\UploadVideoRequest;
use App\Http\Requests\Video\VideoFeedRequest;
use App\Models\Comment;
use App\Models\Video;
use App\Services\VideoService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class VideoController extends Controller
{
    public function __construct(private readonly VideoService $videoService)
    {
    }

    public function index(VideoFeedRequest $request): JsonResponse
    {
        $videos = $this->videoService->feed($request->validated());

        return response()->json([
            'data' => collect($videos->items())->map(fn (Video $video) => $this->formatVideoSummary($video))->all(),
            'meta' => [
                'current_page' => $videos->currentPage(),
                'last_page' => $videos->lastPage(),
                'per_page' => $videos->perPage(),
                'total' => $videos->total(),
            ],
        ]);
    }

    public function upload(UploadVideoRequest $request): JsonResponse
    {
        $video = $this->videoService->upload($request->validated());

        return response()->json([
            'message' => 'Video uploaded successfully.',
            'data' => [
                'id' => $video->id,
                'title' => $video->title,
                'description' => $video->description,
                'video_path' => $video->video_path,
                'video_url' => $this->mediaUrl($video->video_path, 'videos'),
                'thumbnail_path' => $video->thumbnail_path,
                'thumbnail_url' => $this->mediaUrl($video->thumbnail_path, 'thumbnails'),
                'location' => [
                    'latitude' => (float) $video->latitude,
                    'longitude' => (float) $video->longitude,
                    'precision' => $video->location_precision,
                    'country' => $video->country,
                    'city' => $video->city,
                ],
                'category_id' => $video->category_id,
                'created_at' => $video->created_at?->toISOString(),
            ],
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $video = $this->videoService->show($id);

        return response()->json([
            'data' => [
                'id' => $video->id,
                'title' => $video->title,
                'description' => $video->description,
                'video_path' => $video->video_path,
                'video_url' => $this->mediaUrl($video->video_path, 'videos'),
                'download_url' => route('api.videos.download', ['id' => $video->id]),
                'thumbnail_path' => $video->thumbnail_path,
                'thumbnail_url' => $this->mediaUrl($video->thumbnail_path, 'thumbnails'),
                'location' => [
                    'latitude' => (float) $video->latitude,
                    'longitude' => (float) $video->longitude,
                    'precision' => $video->location_precision,
                    'country' => $video->country,
                    'city' => $video->city,
                ],
                'category' => [
                    'id' => $video->category?->id,
                    'name' => $video->category?->name,
                ],
                'views' => (int) $video->views,
                'downloads' => (int) $video->downloads,
                'votes' => [
                    'real' => (int) ($video->real_votes_count ?? 0),
                    'fake' => (int) ($video->fake_votes_count ?? 0),
                    'unsure' => (int) ($video->unsure_votes_count ?? 0),
                ],
                'comments' => $video->comments->map(function (Comment $comment): array {
                    return [
                        'id' => $comment->id,
                        'comment' => $comment->comment,
                        'upvotes' => (int) $comment->upvotes,
                        'downvotes' => (int) $comment->downvotes,
                        'user' => [
                            'id' => $comment->user?->id,
                            'username' => $comment->user?->username,
                        ],
                        'created_at' => $comment->created_at?->toISOString(),
                    ];
                })->all(),
                'created_at' => $video->created_at?->toISOString(),
            ],
        ]);
    }

    public function download(int $id): StreamedResponse
    {
        return $this->videoService->download($id);
    }

    private function formatVideoSummary(Video $video): array
    {
        return [
            'id' => $video->id,
            'title' => $video->title,
            'thumbnail_path' => $video->thumbnail_path,
            'thumbnail_url' => $this->mediaUrl($video->thumbnail_path, 'thumbnails'),
            'location' => [
                'latitude' => (float) $video->latitude,
                'longitude' => (float) $video->longitude,
                'country' => $video->country,
                'city' => $video->city,
            ],
            'votes' => [
                'real' => (int) ($video->real_votes_count ?? 0),
                'fake' => (int) ($video->fake_votes_count ?? 0),
                'unsure' => (int) ($video->unsure_votes_count ?? 0),
            ],
            'created_at' => $video->created_at?->toISOString(),
        ];
    }

    private function mediaUrl(?string $path, string $type): ?string
    {
        if (! $path) {
            return null;
        }

        $normalizedPath = ltrim($path, '/');
        $prefix = $type.'/';

        if (str_starts_with($normalizedPath, $prefix)) {
            $normalizedPath = ltrim(substr($normalizedPath, strlen($prefix)), '/');
        }

        return route('api.media.show', [
            'type' => $type,
            'file' => $normalizedPath,
        ]);
    }
}
