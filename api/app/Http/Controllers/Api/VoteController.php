<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Vote\StoreVoteRequest;
use App\Services\VoteService;
use Illuminate\Http\JsonResponse;

class VoteController extends Controller
{
    public function __construct(private readonly VoteService $voteService)
    {
    }

    public function store(StoreVoteRequest $request, int $id): JsonResponse
    {
        $attributes = $request->validated();

        $result = $this->voteService->storeVote(
            $id,
            (int) $request->user()->id,
            $attributes['vote_type'],
        );

        return response()->json([
            'message' => 'Vote saved successfully.',
            'data' => [
                'vote' => [
                    'id' => $result['vote']->id,
                    'video_id' => $result['vote']->video_id,
                    'user_id' => $result['vote']->user_id,
                    'vote_type' => $result['vote']->vote_type,
                    'created_at' => $result['vote']->created_at?->toISOString(),
                ],
                'counts' => $result['counts'],
            ],
        ]);
    }
}
