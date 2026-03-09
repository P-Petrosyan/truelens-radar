<?php

namespace App\Repositories;

use App\Models\Comment;

class CommentRepository
{
    public function create(int $videoId, int $userId, string $comment): Comment
    {
        return Comment::query()->create([
            'video_id' => $videoId,
            'user_id' => $userId,
            'comment' => $comment,
        ]);
    }
}
