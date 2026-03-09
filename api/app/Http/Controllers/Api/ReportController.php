<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Report\StoreReportRequest;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;

class ReportController extends Controller
{
    public function __construct(private readonly ReportService $reportService)
    {
    }

    public function store(StoreReportRequest $request, int $id): JsonResponse
    {
        $report = $this->reportService->createReport(
            $id,
            (int) $request->user()->id,
            $request->validated()['reason'],
        );

        return response()->json([
            'message' => 'Report submitted successfully.',
            'data' => [
                'id' => $report->id,
                'video_id' => $report->video_id,
                'user_id' => $report->user_id,
                'reason' => $report->reason,
                'created_at' => $report->created_at?->toISOString(),
            ],
        ], 201);
    }
}
