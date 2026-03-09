<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const TABLE = 'videos';

    /**
     * @var array<int, array{name:string,columns:array<int,string>}>
     */
    private array $requiredIndexes = [
        ['name' => 'videos_latitude_geo_idx', 'columns' => ['latitude']],
        ['name' => 'videos_longitude_geo_idx', 'columns' => ['longitude']],
        ['name' => 'videos_lat_lng_geo_idx', 'columns' => ['latitude', 'longitude']],
        ['name' => 'videos_created_at_geo_idx', 'columns' => ['created_at']],
        ['name' => 'videos_category_id_geo_idx', 'columns' => ['category_id']],
        ['name' => 'videos_country_geo_idx', 'columns' => ['country']],
        ['name' => 'videos_city_geo_idx', 'columns' => ['city']],
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        foreach ($this->requiredIndexes as $index) {
            if ($this->hasEquivalentIndex(self::TABLE, $index['columns'])) {
                continue;
            }

            Schema::table(self::TABLE, function (Blueprint $table) use ($index): void {
                $table->index($index['columns'], $index['name']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        foreach ($this->requiredIndexes as $index) {
            if (! $this->hasIndexByName(self::TABLE, $index['name'])) {
                continue;
            }

            Schema::table(self::TABLE, function (Blueprint $table) use ($index): void {
                $table->dropIndex($index['name']);
            });
        }
    }

    /**
     * @param array<int, string> $columns
     */
    private function hasEquivalentIndex(string $table, array $columns): bool
    {
        foreach ($this->loadIndexes($table) as $indexColumns) {
            if ($indexColumns === $columns) {
                return true;
            }
        }

        return false;
    }

    private function hasIndexByName(string $table, string $name): bool
    {
        return array_key_exists($name, $this->loadIndexes($table));
    }

    /**
     * @return array<string, array<int, string>>
     */
    private function loadIndexes(string $table): array
    {
        $driver = DB::connection()->getDriverName();

        if ($driver === 'mysql') {
            return $this->loadMysqlIndexes($table);
        }

        if ($driver === 'sqlite') {
            return $this->loadSqliteIndexes($table);
        }

        return [];
    }

    /**
     * @return array<string, array<int, string>>
     */
    private function loadMysqlIndexes(string $table): array
    {
        $rows = DB::select(sprintf('SHOW INDEX FROM `%s`', $table));

        $indexes = [];

        foreach ($rows as $row) {
            if ($row->Key_name === 'PRIMARY') {
                continue;
            }

            $position = (int) $row->Seq_in_index - 1;
            $indexes[$row->Key_name][$position] = $row->Column_name;
        }

        foreach ($indexes as $name => $columns) {
            ksort($columns);
            $indexes[$name] = array_values($columns);
        }

        return $indexes;
    }

    /**
     * @return array<string, array<int, string>>
     */
    private function loadSqliteIndexes(string $table): array
    {
        $rows = DB::select(sprintf("PRAGMA index_list('%s')", $table));

        $indexes = [];

        foreach ($rows as $row) {
            $name = $row->name;
            $indexInfo = DB::select(sprintf("PRAGMA index_info('%s')", $name));

            $columns = [];
            foreach ($indexInfo as $column) {
                $columns[(int) $column->seqno] = $column->name;
            }

            ksort($columns);
            $indexes[$name] = array_values($columns);
        }

        return $indexes;
    }
};
