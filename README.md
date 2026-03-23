# TrueLensRadar

TrueLensRadar is a global citizen-journalism platform where users can upload real-world event videos, explore events on a map, discuss content, and help the community assess authenticity.

## Repository Structure

- `api/` - Laravel backend (MySQL, Redis, FFmpeg, media storage abstraction)
- `frontend/` - React + Vite frontend (map exploration, feed, upload UI, legal/informational pages)

## Core Features

- Event map with clustering and heatmap
- Event feed with vote summary
- Video upload with location precision (`exact`, `approximate`, `city`)
- Authentication (register/login/logout)
- Event modal with voting and comments
- Policy and legal pages:
  - About
  - Terms of Service
  - Privacy Policy
  - Community Guidelines
  - Content Policy
  - Disclaimer
  - Contact
  - Safety & Responsibility

## Requirements

### Backend (`api`)

- PHP 8.2+
- Composer
- MySQL 8+
- Redis
- FFmpeg (`ffmpeg` binary available in PATH)

### Frontend (`frontend`)

- Node.js 18+
- npm

## Backend Setup (Laravel)

```bash
cd api
composer install
cp .env.example .env
php artisan key:generate
```

Update `.env` with your DB/Redis settings (minimum required):

- `DB_CONNECTION=mysql`
- `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`
- `QUEUE_CONNECTION=redis`
- `CACHE_STORE=redis`
- `VIDEO_STORAGE_DISK=videos`
- `FFMPEG_BIN=ffmpeg`

Run migrations and seeders:

```bash
php artisan migrate --seed
```

Start backend services:

```bash
php artisan serve
php artisan queue:work
```

Backend default URL: `http://127.0.0.1:8000`

## Frontend Setup (React)

```bash
cd frontend
npm install
npm run dev
```

Frontend default URL: `http://localhost:5173`

If needed, set API base URL in frontend env:

- `VITE_API_BASE_URL=http://127.0.0.1:8000/api`

## Upload Flow

1. Open `/upload` in frontend.
2. Click on map to pick location.
3. Coordinates auto-fill in upload form.
4. Submit video (MP4, max 200MB).

## Useful Commands

### Backend

```bash
cd api
php artisan route:list
php artisan test
```

### Frontend

```bash
cd frontend
npm run build
npm run preview
```

## Notes

- User-generated content is moderated by platform rules and legal policies.
- Uploaded content belongs to users; platform may remove content violating policies.
- Map/event responses are optimized for future scaling and frontend integrations.
