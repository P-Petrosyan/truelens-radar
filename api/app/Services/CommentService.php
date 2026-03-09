<?php

namespace App\Services;

use App\Models\Comment;
use App\Repositories\CommentRepository;
use App\Repositories\VideoRepository;

class CommentService
{
    public function __construct(
        private readonly CommentRepository $comments,
        private readonly VideoRepository $videos,
    ) {
    }

    public function createComment(int $videoId, int $userId, string $comment): Comment
    {
        $this->videos->findByIdOrFail($videoId);

        return $this->comments->create($videoId, $userId, $comment);
    }
}
