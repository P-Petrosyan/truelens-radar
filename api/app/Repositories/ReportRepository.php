<?php

namespace App\Repositories;

use App\Models\Report;

class ReportRepository
{
    public function create(int $videoId, int $userId, string $reason): Report
    {
        return Report::query()->create([
            'video_id' => $videoId,
            'user_id' => $userId,
            'reason' => $reason,
        ]);
    }
}
