import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import Login from '../components/Auth/Login';
import Logout from '../components/Auth/Logout';
import Register from '../components/Auth/Register';
import SiteFooter from '../components/SiteFooter';
import VideoUpload from '../components/VideoUpload';
import { clearAuthSession, getAuthSession, setAuthSession } from '../services/api';

function UploadLocationPicker({ onSelectPoint }) {
  useMapEvents({
    click(event) {
      onSelectPoint({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });

  return null;
}

export default function UploadPage() {
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [authSession, setAuthSessionState] = useState(() => getAuthSession());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [successMessage, setSuccessMessage] = useState('');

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
    },
    [closeAuthModal],
  );

  const handleLoggedOut = useCallback(() => {
    clearAuthSession();
    setAuthSessionState(null);
  }, []);

  const selectedText = useMemo(() => {
    if (!selectedPoint) {
      return 'Click on the map to choose upload location.';
    }

    return `Selected coordinates: ${selectedPoint.lat.toFixed(6)}, ${selectedPoint.lng.toFixed(6)}`;
  }, [selectedPoint]);

  return (
    <div className="app-layout">
      <header className="top-bar">
        <div className="top-bar-row">
          <div>
            <h1>TrueLensRadar Upload</h1>
            <p>Select location on the map and upload your event video.</p>
          </div>

          <div className="top-bar-actions">
            {user ? (
              <>
                <span className="user-pill">@{user.username}</span>
                <Link to="/" className="top-bar-link-button">
                  Back to Map
                </Link>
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
                <Link to="/" className="top-bar-link-button">
                  Back to Map
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="upload-map-section">
        <h2>Location Picker</h2>
        <p className="muted">{selectedText}</p>
        <div className="upload-map-shell">
          <MapContainer center={[20, 0]} zoom={2} minZoom={2} className="upload-map-canvas" worldCopyJump>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <UploadLocationPicker onSelectPoint={setSelectedPoint} />
            {selectedPoint && <Marker position={[selectedPoint.lat, selectedPoint.lng]} />}
          </MapContainer>
        </div>
      </section>

      <VideoUpload
        user={user}
        authToken={authToken}
        selectedPoint={selectedPoint}
        defaultCategory="1"
        onRequireAuth={openAuthModal}
        onUploadSuccess={() => setSuccessMessage('Upload completed. You can return to the map feed.')}
      />

      {successMessage && <p className="form-success">{successMessage}</p>}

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

      <SiteFooter />
    </div>
  );
}
