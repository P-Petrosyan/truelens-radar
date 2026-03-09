<?php

namespace App\Services;

use App\Models\Report;
use App\Repositories\ReportRepository;
use App\Repositories\VideoRepository;

class ReportService
{
    public function __construct(
        private readonly ReportRepository $reports,
        private readonly VideoRepository $videos,
    ) {
    }

    public function createReport(int $videoId, int $userId, string $reason): Report
    {
        $this->videos->findByIdOrFail($videoId);

        return $this->reports->create($videoId, $userId, $reason);
    }
}
