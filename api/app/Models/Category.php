<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use HasFactory;

    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
    ];

    public function videos(): HasMany
    {
        return $this->hasMany(Video::class);
    }

    public function videoEvents(): HasMany
    {
        return $this->hasMany(VideoEvent::class);
    }
}
