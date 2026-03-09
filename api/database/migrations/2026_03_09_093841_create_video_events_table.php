<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('video_events', function (Blueprint $table) {
            $table->id();
            $table->string('title')->nullable();
            $table->text('description')->nullable();
            $table->decimal('center_latitude', 10, 7);
            $table->decimal('center_longitude', 10, 7);
            $table->timestamp('start_time');
            $table->timestamp('end_time');
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->timestamps();

            $table->index('center_latitude');
            $table->index('center_longitude');
            $table->index(['center_latitude', 'center_longitude']);
            $table->index('start_time');
            $table->index('end_time');
            $table->index('category_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('video_events');
    }
};
