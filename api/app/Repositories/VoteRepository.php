<?php

namespace App\Repositories;

use App\Models\Vote;

class VoteRepository
{
    public function upsertVote(int $videoId, int $userId, string $voteType): Vote
    {
        return Vote::query()->updateOrCreate(
            [
                'video_id' => $videoId,
                'user_id' => $userId,
            ],
            [
                'vote_type' => $voteType,
            ],
        );
    }

    /**
     * @return array{real:int,fake:int,unsure:int}
     */
    public function voteCountsForVideo(int $videoId): array
    {
        $counts = Vote::query()
            ->where('video_id', $videoId)
            ->selectRaw('vote_type, COUNT(*) as total')
            ->groupBy('vote_type')
            ->pluck('total', 'vote_type');

        return [
            'real' => (int) ($counts['real'] ?? 0),
            'fake' => (int) ($counts['fake'] ?? 0),
            'unsure' => (int) ($counts['unsure'] ?? 0),
        ];
    }
}
