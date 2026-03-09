import { useCallback, useEffect, useMemo, useState } from 'react';
import Login from '../components/Auth/Login';
import Logout from '../components/Auth/Logout';
import Register from '../components/Auth/Register';
import EventModal from '../components/EventModal';
import Filters from '../components/Filters';
import Map from '../components/Map';
import SidebarFeed from '../components/SidebarFeed';
import VideoUpload from '../components/VideoUpload';
import {
  clearAuthSession,
  getAuthSession,
  getCityEvents,
  getLiveEvents,
  getMapEvents,
  getNearbyEvents,
  setAuthSession,
} from '../services/api';

const DEFAULT_BOUNDS = {
  minLat: -85,
  maxLat: 85,
  minLng: -180,
  maxLng: 180,
  zoom: 2,
};

const DEFAULT_FILTERS = {
  city: '',
  radius: 30,
  category: '',
  heatmap: true,
  clustering: true,
  liveOnlyRecent: false,
  liveMinutes: 10,
};

function sortByCreatedAtDesc(events) {
  return [...events].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function applyCategoryFilter(events, categoryId) {
  if (!categoryId) {
    return events;
  }

  return events.filter((event) => String(event.category_id) === String(categoryId));
}

export default function HomePage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [events, setEvents] = useState([]);
  const [rawEvents, setRawEvents] = useState([]);
  const [latestEvents, setLatestEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('map');
  const [bounds, setBounds] = useState(DEFAULT_BOUNDS);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [uploadOpen, setUploadOpen] = useState(false);

  const [authSession, setAuthSessionState] = useState(() => getAuthSession());

  const user = authSession?.user || null;
  const authToken = authSession?.token || null;

  const openAuthModal = useCallback((mode = 'login') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const handleAuthSuccess = useCallback(
    (session) => {
      setAuthSession(session);
      setAuthSessionState(session);
      closeAuthModal();
      setUploadOpen(true);
    },
    [closeAuthModal],
  );

  const handleLoggedOut = useCallback(() => {
    clearAuthSession();
    setAuthSessionState(null);
    setUploadOpen(false);
  }, []);

  const updateEventState = useCallback((nextEvents, categoryId) => {
    setRawEvents(nextEvents);
    setEvents(applyCategoryFilter(nextEvents, categoryId));
  }, []);

  const loadMapEvents = useCallback(
    async (nextBounds, categoryId = '') => {
      setLoading(true);
      setError('');

      try {
        const response = await getMapEvents(nextBounds, categoryId, {
          zoom: nextBounds.zoom,
          includeClusterKey: true,
        });

        updateEventState(response.events, categoryId);
        setViewMode('map');
      } catch (requestError) {
        setError(requestError.message || 'Failed to load map events.');
      } finally {
        setLoading(false);
      }
    },
    [updateEventState],
  );

  const loadLiveEvents = useCallback(async ({ all = true, minutes = 10 } = {}) => {
    try {
      const liveEvents = await getLiveEvents({ all, minutes });
      const sorted = sortByCreatedAtDesc(liveEvents);
      setLatestEvents(sorted);

      // Future websocket integration: replace polling with push updates from live event channels.
      if (viewMode === 'live') {
        updateEventState(sorted, filters.category);
      }
    } catch {
      // Ignore live refresh errors to keep map interactions responsive.
    }
  }, [filters.category, updateEventState, viewMode]);

  useEffect(() => {
    loadLiveEvents({ all: !DEFAULT_FILTERS.liveOnlyRecent, minutes: DEFAULT_FILTERS.liveMinutes });
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      loadLiveEvents({
        all: !filters.liveOnlyRecent,
        minutes: Number(filters.liveMinutes) || 10,
      });
    }, 60_000);

    return () => clearInterval(intervalId);
  }, [filters.liveMinutes, filters.liveOnlyRecent, loadLiveEvents]);

  useEffect(() => {
    if (viewMode !== 'live') {
      return;
    }

    loadLiveEvents({
      all: !filters.liveOnlyRecent,
      minutes: Number(filters.liveMinutes) || 10,
    });
  }, [filters.liveMinutes, filters.liveOnlyRecent, loadLiveEvents, viewMode]);

  useEffect(() => {
    if (viewMode !== 'map') {
      return;
    }

    loadMapEvents(bounds, filters.category);
  }, [bounds, filters.category, loadMapEvents, viewMode]);

  useEffect(() => {
    if (viewMode === 'map') {
      return;
    }

    setEvents(applyCategoryFilter(rawEvents, filters.category));
  }, [filters.category, rawEvents, viewMode]);

  const handleViewportChange = useCallback(
    (nextBounds) => {
      setBounds((prev) => {
        const epsilon = 0.00001;
        const changed =
          Math.abs(prev.minLat - nextBounds.minLat) > epsilon ||
          Math.abs(prev.maxLat - nextBounds.maxLat) > epsilon ||
          Math.abs(prev.minLng - nextBounds.minLng) > epsilon ||
          Math.abs(prev.maxLng - nextBounds.maxLng) > epsilon ||
          prev.zoom !== nextBounds.zoom;

        return changed ? nextBounds : prev;
      });
    },
    [],
  );

  const handleCitySearch = useCallback(async () => {
    if (!filters.city.trim()) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const cityEvents = await getCityEvents(filters.city.trim(), filters.radius, {
        zoom: bounds.zoom,
        includeClusterKey: true,
      });
      updateEventState(cityEvents, filters.category);
      setViewMode('city');
    } catch (requestError) {
      setError(requestError.message || 'Failed to load city events.');
    } finally {
      setLoading(false);
    }
  }, [bounds.zoom, filters.category, filters.city, filters.radius, updateEventState]);

  const handleRadiusSearch = useCallback(async () => {
    if (!selectedPoint) {
      setError('Select a point on the map first, then run radius search.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const nearbyEvents = await getNearbyEvents(selectedPoint.lat, selectedPoint.lng, filters.radius, {
        zoom: bounds.zoom,
        includeClusterKey: true,
      });
      updateEventState(nearbyEvents, filters.category);
      setViewMode('near');
    } catch (requestError) {
      setError(requestError.message || 'Failed to load nearby events.');
    } finally {
      setLoading(false);
    }
  }, [bounds.zoom, filters.category, filters.radius, selectedPoint, updateEventState]);

  const handleShowLive = useCallback(async () => {
    setViewMode('live');
    await loadLiveEvents({
      all: !filters.liveOnlyRecent,
      minutes: Number(filters.liveMinutes) || 10,
    });
  }, [filters.liveMinutes, filters.liveOnlyRecent, loadLiveEvents]);

  const handleUploadPreviewRadius = useCallback(
    async (point, radiusKm) => {
      setLoading(true);
      setError('');

      try {
        const nearbyEvents = await getNearbyEvents(point.lat, point.lng, radiusKm, {
          zoom: bounds.zoom,
          includeClusterKey: true,
        });

        updateEventState(nearbyEvents, filters.category);
        setViewMode('near');
      } catch (requestError) {
        setError(requestError.message || 'Failed to preview nearby events.');
      } finally {
        setLoading(false);
      }
    },
    [bounds.zoom, filters.category, updateEventState],
  );

  const handleUploadSuccess = useCallback(async () => {
    await loadMapEvents(bounds, filters.category);
    await loadLiveEvents();
    setViewMode('map');
  }, [bounds, filters.category, loadLiveEvents, loadMapEvents]);

  const handlePreviewVoteUpdate = useCallback((eventId, counts) => {
    const applyVoteCounts = (collection) =>
      collection.map((eventItem) => {
        if (Number(eventItem.event_id) !== Number(eventId)) {
          return eventItem;
        }

        return {
          ...eventItem,
          votes_summary: {
            real: Number(counts.real || 0),
            fake: Number(counts.fake || 0),
            unsure: Number(counts.unsure || 0),
          },
          votes_real: Number(counts.real || 0),
          votes_fake: Number(counts.fake || 0),
          votes_unsure: Number(counts.unsure || 0),
        };
      });

    setEvents((prev) => applyVoteCounts(prev));
    setRawEvents((prev) => applyVoteCounts(prev));
    setLatestEvents((prev) => applyVoteCounts(prev));
  }, []);

  const sidebarEvents = useMemo(() => {
    if (viewMode === 'live') {
      return applyCategoryFilter(latestEvents, filters.category);
    }

    return sortByCreatedAtDesc(events);
  }, [events, filters.category, latestEvents, viewMode]);

  return (
    <div className="app-layout">
      <header className="top-bar">
        <div className="top-bar-row">
          <div>
            <h1>TrueLensRadar</h1>
            <p>Interactive event map for global citizen journalism and public awareness.</p>
          </div>

          <div className="top-bar-actions">
            {user ? (
              <>
                <span className="user-pill">@{user.username}</span>
                <button type="button" onClick={() => setUploadOpen((value) => !value)}>
                  {uploadOpen ? 'Hide Upload' : 'Upload Video'}
                </button>
                <Logout onLoggedOut={handleLoggedOut} />
              </>
            ) : (
              <>
                <button type="button" onClick={() => openAuthModal('login')}>
                  Login
                </button>
                <button type="button" onClick={() => openAuthModal('register')}>
                  Register
                </button>
                <button type="button" onClick={() => openAuthModal('login')}>
                  Upload Video
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {uploadOpen && (
        <VideoUpload
          user={user}
          authToken={authToken}
          selectedPoint={selectedPoint}
          defaultCategory={filters.category || '1'}
          onRequireAuth={openAuthModal}
          onUploadSuccess={handleUploadSuccess}
          onPreviewRadius={handleUploadPreviewRadius}
        />
      )}

      <Filters
        filters={filters}
        onChange={setFilters}
        onCitySearch={handleCitySearch}
        onRadiusSearch={handleRadiusSearch}
        onResetMap={() => loadMapEvents(bounds, filters.category)}
        onShowLive={handleShowLive}
        canRunRadiusSearch={Boolean(selectedPoint)}
      />

      {error && <div className="error-banner">{error}</div>}

      <div className="content-grid">
        <section className="map-panel">
          <Map
            events={events}
            selectedEvent={selectedEvent}
            selectedPoint={selectedPoint}
            onMarkerSelect={setSelectedEvent}
            onViewportChange={handleViewportChange}
            onMapPointSelect={setSelectedPoint}
            heatmapEnabled={filters.heatmap}
            clusteringEnabled={filters.clustering}
            loading={loading}
          />
        </section>

        <SidebarFeed
          events={sidebarEvents}
          user={user}
          authToken={authToken}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((value) => !value)}
          onRequireAuth={openAuthModal}
          onVoteUpdated={handlePreviewVoteUpdate}
          onSelectEvent={(event) => setSelectedEvent(event)}
        />
      </div>

      <EventModal
        event={selectedEvent}
        user={user}
        authToken={authToken}
        onRequireAuth={openAuthModal}
        onClose={() => setSelectedEvent(null)}
      />

      {authModalOpen && (
        <div className="modal-overlay" role="presentation" onClick={closeAuthModal}>
          <div className="modal auth-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <button className="close-button" type="button" onClick={closeAuthModal}>
              Close
            </button>

            {authMode === 'register' ? (
              <Register onSuccess={handleAuthSuccess} onSwitchToLogin={() => setAuthMode('login')} />
            ) : (
              <Login onSuccess={handleAuthSuccess} onSwitchToRegister={() => setAuthMode('register')} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
