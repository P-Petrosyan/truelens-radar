<?php

namespace App\Services;

use App\Models\Vote;
use App\Repositories\VideoRepository;
use App\Repositories\VoteRepository;

class VoteService
{
    public function __construct(
        private readonly VoteRepository $votes,
        private readonly VideoRepository $videos,
    ) {
    }

    /**
     * @return array{vote:Vote,counts:array{real:int,fake:int,unsure:int}}
     */
    public function storeVote(int $videoId, int $userId, string $voteType): array
    {
        $this->videos->findByIdOrFail($videoId);

        $vote = $this->votes->upsertVote($videoId, $userId, $voteType);

        return [
            'vote' => $vote,
            'counts' => $this->votes->voteCountsForVideo($videoId),
        ];
    }
}
