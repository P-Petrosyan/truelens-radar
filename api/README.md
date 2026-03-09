# OpenWitness

OpenWitness is a citizen journalism backend API built with Laravel.
It supports anonymous-capable auth, video uploads, verification voting, comments, reporting, and video downloads.

## Tech Stack

- Laravel 12
- MySQL
- Redis (cache + queues)
- FFmpeg (video metadata stripping + thumbnail generation)
- Sanctum (API token auth)

## Prerequisites

Install and run locally:

- PHP 8.2+
- Composer
- MySQL 8+
- Redis 6+
- FFmpeg

Example FFmpeg install:

- macOS (Homebrew): `brew install ffmpeg`
- Ubuntu/Debian: `sudo apt-get install ffmpeg`

## 1. Install dependencies

```bash
composer install
```

## 2. Configure environment

Copy env file and set values:

```bash
cp .env.example .env
php artisan key:generate
```

Update `.env` at minimum:

```env
APP_NAME=OpenWitness
APP_URL=http://localhost:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=openwitness
DB_USERNAME=root
DB_PASSWORD=

REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=null

CACHE_STORE=redis
QUEUE_CONNECTION=redis

VIDEO_STORAGE_DISK=videos
FFMPEG_BIN=ffmpeg
```

## 3. Run migrations and seed categories

```bash
php artisan migrate --seed
```

## 4. Run the API

```bash
php artisan serve
```

API base URL:

```text
http://127.0.0.1:8000/api
```

## 5. Run queue worker (recommended)

```bash
php artisan queue:work
```

## Auth flow (Sanctum token)

1. `POST /api/auth/register`
2. `POST /api/auth/login`
3. Send token in header for protected routes:

```text
Authorization: Bearer <token>
```

## Main API endpoints

Public:

- `GET /api/videos`
- `GET /api/videos/{id}`
- `GET /api/videos/{id}/download`

Authenticated:

- `POST /api/auth/logout`
- `POST /api/videos/upload`
- `POST /api/videos/{id}/vote`
- `POST /api/videos/{id}/comment`
- `POST /api/videos/{id}/report`

## Notes

- Upload validation: MP4 only, max 200MB.
- Upload processing uses FFmpeg to strip metadata and generate a thumbnail.
- Storage is abstracted for future S3/R2 switching via `VIDEO_STORAGE_DISK`.
