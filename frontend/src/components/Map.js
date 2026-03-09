import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet.heat';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function realVoteRatio(event) {
  const real = event.votes_summary?.real || 0;
  const fake = event.votes_summary?.fake || 0;

  if (real + fake === 0) {
    return 0.5;
  }

  return real / (real + fake);
}

function markerColor(event) {
  const ratio = realVoteRatio(event);

  if (ratio >= 0.75) return '#2a9d8f';
  if (ratio >= 0.5) return '#e9c46a';
  return '#e76f51';
}

function markerSize(event) {
  const count = event.number_of_videos_in_event || 1;
  return Math.max(20, Math.min(44, 18 + count * 2));
}

function buildMarkerIcon(event) {
  const size = markerSize(event);
  const color = markerColor(event);

  return L.divIcon({
    className: 'event-marker-wrapper',
    html: `<div style="width:${size}px;height:${size}px;background:${color};border:2px solid #fff;border-radius:50%;box-shadow:0 2px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:#111;font-size:11px;font-weight:700;">${event.number_of_videos_in_event || 1}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function ViewportListener({ onViewportChange, onMapPointSelect }) {
  const map = useMapEvents({
    moveend() {
      const bounds = map.getBounds();
      onViewportChange({
        minLat: bounds.getSouth(),
        maxLat: bounds.getNorth(),
        minLng: bounds.getWest(),
        maxLng: bounds.getEast(),
        zoom: map.getZoom(),
      });
    },
    zoomend() {
      const bounds = map.getBounds();
      onViewportChange({
        minLat: bounds.getSouth(),
        maxLat: bounds.getNorth(),
        minLng: bounds.getWest(),
        maxLng: bounds.getEast(),
        zoom: map.getZoom(),
      });
    },
    click(event) {
      onMapPointSelect({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });

  useEffect(() => {
    const bounds = map.getBounds();
    onViewportChange({
      minLat: bounds.getSouth(),
      maxLat: bounds.getNorth(),
      minLng: bounds.getWest(),
      maxLng: bounds.getEast(),
      zoom: map.getZoom(),
    });
  }, [map, onViewportChange]);

  return null;
}

function FocusOnEvent({ event }) {
  const map = useMap();

  useEffect(() => {
    if (!event) return;

    map.flyTo([event.average_latitude, event.average_longitude], Math.max(map.getZoom(), 8), {
      duration: 0.8,
    });
  }, [event, map]);

  return null;
}

function HeatmapLayer({ events }) {
  const map = useMap();

  useEffect(() => {
    if (!events.length) return undefined;

    // Future heatmap intensity scaling: factor in recency and trending score from backend.
    const points = events.map((event) => [
      event.average_latitude,
      event.average_longitude,
      Math.min(1, ((event.number_of_videos_in_event || 0) + (event.votes_summary?.real || 0)) / 20),
    ]);

    const layer = L.heatLayer(points, {
      radius: 28,
      blur: 20,
      maxZoom: 14,
      minOpacity: 0.35,
    }).addTo(map);

    return () => {
      map.removeLayer(layer);
    };
  }, [events, map]);

  return null;
}

export default function Map({
  events,
  selectedEvent,
  selectedPoint,
  onMarkerSelect,
  onViewportChange,
  onMapPointSelect,
  heatmapEnabled,
  clusteringEnabled,
  loading,
}) {
  const markers = useMemo(() => {
    return events
      .filter((event) => Number.isFinite(event.average_latitude) && Number.isFinite(event.average_longitude))
      .map((event) => (
        <Marker
          key={event.event_id}
          position={[event.average_latitude, event.average_longitude]}
          icon={buildMarkerIcon(event)}
          eventHandlers={{
            click: () => onMarkerSelect(event),
          }}
        >
          <Popup>
            <strong>{event.title || 'Untitled event'}</strong>
            <div>Videos: {event.number_of_videos_in_event || 0}</div>
            <div>
              Votes: R {event.votes_summary?.real || 0} / F {event.votes_summary?.fake || 0} / U{' '}
              {event.votes_summary?.unsure || 0}
            </div>
          </Popup>
        </Marker>
      ));
  }, [events, onMarkerSelect]);

  return (
    <div className="map-shell">
      {loading && <div className="map-loading">Loading events…</div>}

      <MapContainer center={[20, 0]} zoom={2} minZoom={2} className="map-canvas" worldCopyJump>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ViewportListener onViewportChange={onViewportChange} onMapPointSelect={onMapPointSelect} />
        <FocusOnEvent event={selectedEvent} />

        {heatmapEnabled && <HeatmapLayer events={events} />}

        {selectedPoint && (
          <CircleMarker center={[selectedPoint.lat, selectedPoint.lng]} radius={8} pathOptions={{ color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 0.8 }} />
        )}

        {clusteringEnabled ? <MarkerClusterGroup chunkedLoading>{markers}</MarkerClusterGroup> : markers}
      </MapContainer>
    </div>
  );
}
