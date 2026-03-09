<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Comment\StoreCommentRequest;
use App\Services\CommentService;
use Illuminate\Http\JsonResponse;

class CommentController extends Controller
{
    public function __construct(private readonly CommentService $commentService)
    {
    }

    public function store(StoreCommentRequest $request, int $id): JsonResponse
    {
        $comment = $this->commentService->createComment(
            $id,
            (int) $request->user()->id,
            $request->validated()['comment'],
        );

        return response()->json([
            'message' => 'Comment posted successfully.',
            'data' => [
                'id' => $comment->id,
                'video_id' => $comment->video_id,
                'user_id' => $comment->user_id,
                'comment' => $comment->comment,
                'upvotes' => (int) $comment->upvotes,
                'downvotes' => (int) $comment->downvotes,
                'created_at' => $comment->created_at?->toISOString(),
            ],
        ], 201);
    }
}
