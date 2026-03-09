# OpenWitness Frontend (Scaffold)

This folder is a standalone React/Vite frontend workspace.

## Structure

- `src/components/MapView.jsx` - map + clustering/heatmap integration point
- `src/components/EventFeed.jsx` - grouped event list
- `src/components/VideoPlayer.jsx` - event video playback UI
- `src/services/api.js` - API client for map/event endpoints

## Run

```bash
npm install
npm run dev
```

Set API URL if needed:

```bash
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```
