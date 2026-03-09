<?php

namespace App\Repositories;

use App\Models\Video;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;

class VideoRepository
{
    public function create(array $attributes): Video
    {
        return Video::query()->create($attributes);
    }

    public function feed(array $filters, int $perPage = 15): LengthAwarePaginator
    {
        $query = $this->withVoteCounts(Video::query())
            ->with('category:id,name');

        $category = $filters['category'] ?? null;
        if (! empty($category)) {
            if (is_numeric($category)) {
                $query->where('category_id', (int) $category);
            } else {
                $query->whereHas('category', function (Builder $builder) use ($category): void {
                    $builder->where('name', $category);
                });
            }
        }

        if (! empty($filters['country'])) {
            $query->where('country', $filters['country']);
        }

        $latest = filter_var($filters['latest'] ?? true, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($latest === false) {
            $query->oldest('created_at');
        } else {
            $query->latest('created_at');
        }

        return $query->paginate($perPage);
    }

    public function findByIdOrFail(int $videoId): Video
    {
        return Video::query()->findOrFail($videoId);
    }

    public function findForShowOrFail(int $videoId): Video
    {
        return $this->withVoteCounts(Video::query())
            ->with([
                'category:id,name',
                'comments' => function (Builder|Relation $builder): void {
                    $builder->latest('created_at')->with('user:id,username');
                },
            ])
            ->findOrFail($videoId);
    }

    public function incrementViews(Video $video): void
    {
        $video->increment('views');
    }

    public function incrementDownloads(Video $video): void
    {
        $video->increment('downloads');
    }

    private function withVoteCounts(Builder $query): Builder
    {
        return $query->withCount([
            'votes as real_votes_count' => fn (Builder|Relation $builder) => $builder->where('vote_type', 'real'),
            'votes as fake_votes_count' => fn (Builder|Relation $builder) => $builder->where('vote_type', 'fake'),
            'votes as unsure_votes_count' => fn (Builder|Relation $builder) => $builder->where('vote_type', 'unsure'),
        ]);
    }
}
