import { useEffect, useMemo, useState } from 'react';
import { uploadVideo } from '../services/api';

const CATEGORY_OPTIONS = [
  { value: '1', label: 'Conflict' },
  { value: '2', label: 'Protest' },
  { value: '3', label: 'Natural Disaster' },
  { value: '4', label: 'Accident' },
  { value: '5', label: 'Politics' },
  { value: '6', label: 'Environment' },
  { value: '7', label: 'Public Safety' },
];

const MAX_SIZE_BYTES = 200 * 1024 * 1024;

export default function VideoUpload({
  user,
  authToken,
  selectedPoint,
  defaultCategory,
  onRequireAuth,
  onUploadSuccess,
  onPreviewRadius,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: defaultCategory || '1',
    country: '',
    city: '',
    locationPrecision: 'exact',
    latitude: '',
    longitude: '',
    cityCenterLatitude: '',
    cityCenterLongitude: '',
    mapRadiusKm: 30,
  });
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selectedPoint) return;

    setForm((prev) => ({
      ...prev,
      latitude: selectedPoint.lat.toFixed(6),
      longitude: selectedPoint.lng.toFixed(6),
    }));
  }, [selectedPoint]);

  useEffect(() => {
    if (defaultCategory) {
      setForm((prev) => ({ ...prev, categoryId: defaultCategory }));
    }
  }, [defaultCategory]);

  const isAuthenticated = Boolean(user && authToken);

  const canSubmit = useMemo(() => {
    return (
      isAuthenticated &&
      file &&
      form.title.trim() &&
      form.country.trim() &&
      form.categoryId &&
      form.latitude !== '' &&
      form.longitude !== ''
    );
  }, [authToken, file, form.categoryId, form.country, form.latitude, form.longitude, form.title, isAuthenticated, user]);

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileChange = (event) => {
    setMessage('');
    setError('');

    const nextFile = event.target.files?.[0] || null;

    if (!nextFile) {
      setFile(null);
      return;
    }

    if (nextFile.type !== 'video/mp4') {
      setFile(null);
      setError('Only MP4 files are supported.');
      return;
    }

    if (nextFile.size > MAX_SIZE_BYTES) {
      setFile(null);
      setError('File is too large. Max size is 200MB.');
      return;
    }

    setFile(nextFile);
  };

  const handleUseMapPointForCityCenter = () => {
    if (!selectedPoint) {
      setError('Click a point on the map first to use as city center.');
      return;
    }

    setForm((prev) => ({
      ...prev,
      cityCenterLatitude: selectedPoint.lat.toFixed(6),
      cityCenterLongitude: selectedPoint.lng.toFixed(6),
    }));
  };

  const handlePreviewRadius = () => {
    if (!selectedPoint) {
      setError('Select a map point first to preview radius events.');
      return;
    }

    onPreviewRadius?.(selectedPoint, Number(form.mapRadiusKm));
  };

  const clearForm = () => {
    setForm((prev) => ({
      ...prev,
      title: '',
      description: '',
      country: '',
      city: '',
      locationPrecision: 'exact',
      cityCenterLatitude: '',
      cityCenterLongitude: '',
    }));
    setFile(null);
    setProgress(0);
  };

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!isAuthenticated) {
      onRequireAuth?.('login');
      return;
    }

    if (!canSubmit) {
      setError('Please fill all required fields and select a valid video file.');
      return;
    }

    const payload = new FormData();
    payload.append('video', file);
    payload.append('title', form.title.trim());
    payload.append('description', form.description.trim());
    payload.append('category_id', form.categoryId);
    payload.append('country', form.country.trim());
    payload.append('city', form.city.trim());
    payload.append('latitude', String(form.latitude));
    payload.append('longitude', String(form.longitude));
    payload.append('location_precision', form.locationPrecision);

    if (form.cityCenterLatitude && form.cityCenterLongitude) {
      payload.append('city_center_latitude', String(form.cityCenterLatitude));
      payload.append('city_center_longitude', String(form.cityCenterLongitude));
    }

    setUploading(true);
    setProgress(0);

    try {
      await uploadVideo(payload, {
        token: authToken,
        onProgress: (nextProgress) => setProgress(nextProgress),
      });

      setMessage('Video uploaded successfully.');
      clearForm();
      onUploadSuccess?.();
    } catch (requestError) {
      if (requestError.status === 401) {
        onRequireAuth?.('login');
      }

      setError(requestError.message || 'Upload failed. Please check your input and try again.');
    } finally {
      setUploading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <section className="upload-panel compact">
        <h3>Video upload</h3>
        <p className="muted">Login or register to upload a new eyewitness video.</p>
        <button type="button" onClick={() => onRequireAuth?.('login')}>
          Login to upload
        </button>
      </section>
    );
  }

  return (
    <section className="upload-panel">
      <h3>Upload video</h3>
      <p className="muted">Logged in as {user.username}</p>

      <form className="upload-form" onSubmit={submit}>
        <label htmlFor="upload-video-file">Video (MP4, max 200MB)</label>
        <input id="upload-video-file" type="file" accept="video/mp4" onChange={handleFileChange} />

        <label htmlFor="upload-title">Title</label>
        <input id="upload-title" type="text" value={form.title} onChange={(event) => update('title', event.target.value)} />

        <label htmlFor="upload-description">Description</label>
        <textarea id="upload-description" rows="3" value={form.description} onChange={(event) => update('description', event.target.value)} />

        <div className="upload-grid two">
          <div>
            <label htmlFor="upload-category">Category</label>
            <select id="upload-category" value={form.categoryId} onChange={(event) => update('categoryId', event.target.value)}>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="upload-precision">Location precision</label>
            <select id="upload-precision" value={form.locationPrecision} onChange={(event) => update('locationPrecision', event.target.value)}>
              <option value="exact">Exact</option>
              <option value="approximate">Approximate (privacy offset)</option>
              <option value="city">City center</option>
            </select>
          </div>
        </div>

        <div className="upload-grid two">
          <div>
            <label htmlFor="upload-country">Country</label>
            <input id="upload-country" type="text" value={form.country} onChange={(event) => update('country', event.target.value)} />
          </div>
          <div>
            <label htmlFor="upload-city">City</label>
            <input id="upload-city" type="text" value={form.city} onChange={(event) => update('city', event.target.value)} />
          </div>
        </div>

        <div className="upload-grid two">
          <div>
            <label htmlFor="upload-latitude">Latitude</label>
            <input id="upload-latitude" type="number" step="0.000001" value={form.latitude} onChange={(event) => update('latitude', event.target.value)} />
          </div>
          <div>
            <label htmlFor="upload-longitude">Longitude</label>
            <input id="upload-longitude" type="number" step="0.000001" value={form.longitude} onChange={(event) => update('longitude', event.target.value)} />
          </div>
        </div>

        <div className="inline-actions">
          <button type="button" onClick={handleUseMapPointForCityCenter}>
            Use selected map point as city center
          </button>
          <p className="muted small">Click on map to set base coordinates. City precision can use city center coords.</p>
        </div>

        <div className="upload-grid two">
          <div>
            <label htmlFor="upload-city-center-lat">City center latitude (optional)</label>
            <input
              id="upload-city-center-lat"
              type="number"
              step="0.000001"
              value={form.cityCenterLatitude}
              onChange={(event) => update('cityCenterLatitude', event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="upload-city-center-lng">City center longitude (optional)</label>
            <input
              id="upload-city-center-lng"
              type="number"
              step="0.000001"
              value={form.cityCenterLongitude}
              onChange={(event) => update('cityCenterLongitude', event.target.value)}
            />
          </div>
        </div>

        <div className="radius-preview-row">
          <label htmlFor="upload-radius">Radius preview: {form.mapRadiusKm} km</label>
          <input
            id="upload-radius"
            type="range"
            min="1"
            max="250"
            value={form.mapRadiusKm}
            onChange={(event) => update('mapRadiusKm', Number(event.target.value))}
          />
          <button type="button" onClick={handlePreviewRadius}>
            Preview nearby events
          </button>
        </div>

        {/* Future: add drag-and-drop upload, automatic thumbnail preview, and resumable chunks. */}
        {uploading && (
          <div className="upload-progress">
            <div className="upload-progress-bar" style={{ width: `${progress}%` }} />
          </div>
        )}

        {message && <p className="form-success">{message}</p>}
        {error && <p className="form-error">{error}</p>}

        <button type="submit" disabled={uploading || !canSubmit}>
          {uploading ? `Uploading ${progress}%` : 'Upload video'}
        </button>
      </form>
    </section>
  );
}
