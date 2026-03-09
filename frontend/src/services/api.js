const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';
const API_ORIGIN = new URL(API_BASE, window.location.origin).origin;

const AUTH_STORAGE_KEY = 'truelensradar_auth_session';

function readAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);

    if (!parsed?.token || !parsed?.user) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function extractErrorMessage(payload, fallbackMessage) {
  if (!payload) return fallbackMessage;

  if (payload.exception) {
    return fallbackMessage;
  }

  if (typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message;
  }

  if (payload.errors && typeof payload.errors === 'object') {
    const firstKey = Object.keys(payload.errors)[0];
    const firstError = payload.errors[firstKey]?.[0];
    if (firstError) return firstError;
  }

  return fallbackMessage;
}

function encodePath(path) {
  return path
    .split('/')
    .filter((segment) => segment.length > 0)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function normalizeMediaUrl(path) {
  if (!path || typeof path !== 'string') {
    return null;
  }

  const value = path.trim();
  if (!value) {
    return null;
  }

  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value;
  }

  if (value.startsWith('/api/media/')) {
    return `${API_ORIGIN}${value}`;
  }

  if (value.startsWith('/storage/thumbnails/')) {
    const file = value.slice('/storage/thumbnails/'.length);
    return `${API_BASE}/media/thumbnails/${encodePath(file)}`;
  }

  if (value.startsWith('/storage/videos/')) {
    const file = value.slice('/storage/videos/'.length);
    return `${API_BASE}/media/videos/${encodePath(file)}`;
  }

  if (value.startsWith('thumbnails/')) {
    const file = value.slice('thumbnails/'.length);
    return `${API_BASE}/media/thumbnails/${encodePath(file)}`;
  }

  if (value.startsWith('videos/')) {
    const file = value.slice('videos/'.length);
    return `${API_BASE}/media/videos/${encodePath(file)}`;
  }

  if (value.startsWith('/')) {
    return `${API_ORIGIN}${value}`;
  }

  return `${API_ORIGIN}/${value}`;
}

function getHeaders({ includeJson = false, token } = {}) {
  const session = readAuthSession();
  const authToken = token || session?.token || null;

  const headers = {
    Accept: 'application/json',
  };

  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  return headers;
}

async function request(path, { method = 'GET', params = {}, body, token, includeJson = false } = {}) {
  const url = new URL(`${API_BASE}${path}`);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      if (typeof value === 'boolean') {
        url.searchParams.set(key, value ? '1' : '0');
        return;
      }

      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url.toString(), {
    method,
    headers: getHeaders({ includeJson, token }),
    body,
  });

  let payload = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const fallbackMessage =
      response.status >= 500
        ? 'Server error. Please try again.'
        : `Request failed: ${response.status}`;
    const error = new Error(extractErrorMessage(payload, fallbackMessage));
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

function normalizeSessionResponse(responsePayload) {
  const token = responsePayload?.data?.token;
  const user = responsePayload?.data?.user;

  if (!token || !user) {
    throw new Error('Invalid authentication response.');
  }

  return { token, user };
}

function normalizeEvent(payload) {
  return {
    event_id: payload.event_id ?? payload.id,
    id: payload.id ?? payload.event_id,
    title: payload.title,
    description: payload.description,
    category_id: payload.category_id,
    first_video_id: payload.first_video_id ?? null,
    first_video_thumbnail: normalizeMediaUrl(payload.first_video_thumbnail || payload.thumbnail || null),
    thumbnail: normalizeMediaUrl(payload.thumbnail || payload.first_video_thumbnail || null),
    number_of_videos_in_event: payload.number_of_videos_in_event ?? payload.video_count ?? 0,
    average_latitude: Number(payload.average_latitude ?? payload.location?.latitude ?? 0),
    average_longitude: Number(payload.average_longitude ?? payload.location?.longitude ?? 0),
    votes_summary:
      payload.votes_summary ||
      payload.votes || {
        real: Number(payload.votes_real || 0),
        fake: Number(payload.votes_fake || 0),
        unsure: Number(payload.votes_unsure || 0),
      },
    start_time: payload.start_time,
    end_time: payload.end_time,
    created_at: payload.created_at,
    cluster_key: payload.cluster_key,
    distance_km: payload.distance_km,
    first_video_url: normalizeMediaUrl(payload.first_video_url || null),
    video_url: normalizeMediaUrl(payload.video_url || payload.video_path || null),
  };
}

function normalizeVideoComment(payload) {
  return {
    id: payload?.id,
    comment: payload?.comment || '',
    upvotes: Number(payload?.upvotes || 0),
    downvotes: Number(payload?.downvotes || 0),
    created_at: payload?.created_at || null,
    user: {
      id: payload?.user?.id || null,
      username: payload?.user?.username || 'Anonymous',
    },
  };
}

function normalizeVideoDetails(payload) {
  return {
    id: payload?.id,
    title: payload?.title || '',
    description: payload?.description || '',
    video_url: normalizeMediaUrl(payload?.video_url || payload?.video_path || null),
    thumbnail_url: normalizeMediaUrl(payload?.thumbnail_url || payload?.thumbnail_path || null),
    category: {
      id: payload?.category?.id ?? null,
      name: payload?.category?.name || 'Uncategorized',
    },
    votes: {
      real: Number(payload?.votes?.real || 0),
      fake: Number(payload?.votes?.fake || 0),
      unsure: Number(payload?.votes?.unsure || 0),
    },
    comments: Array.isArray(payload?.comments) ? payload.comments.map(normalizeVideoComment) : [],
    created_at: payload?.created_at || null,
    location: payload?.location || null,
  };
}

function normalizeFeatureCollection(featureCollection) {
  const features = featureCollection?.features || [];

  return features.map((feature) => {
    const [longitude, latitude] = feature.geometry?.coordinates || [0, 0];
    return normalizeEvent({
      ...(feature.properties || {}),
      average_latitude: latitude,
      average_longitude: longitude,
    });
  });
}

export function getAuthSession() {
  return readAuthSession();
}

export function setAuthSession(session) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export function clearAuthSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

export async function registerUser(payload) {
  const response = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    includeJson: true,
  });

  return normalizeSessionResponse(response);
}

export async function loginUser(payload) {
  const response = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    includeJson: true,
  });

  return normalizeSessionResponse(response);
}

export async function logoutUser() {
  try {
    await request('/auth/logout', {
      method: 'POST',
    });
  } finally {
    clearAuthSession();
  }
}

export function uploadVideo(formData, { token, onProgress } = {}) {
  const authToken = token || readAuthSession()?.token;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open('POST', `${API_BASE}/videos/upload`);
    xhr.setRequestHeader('Accept', 'application/json');

    if (authToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
    }

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || typeof onProgress !== 'function') {
        return;
      }

      const percentage = Math.min(100, Math.round((event.loaded / event.total) * 100));
      onProgress(percentage);
    };

    xhr.onload = () => {
      let payload = null;

      try {
        payload = JSON.parse(xhr.responseText || '{}');
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload);
        return;
      }

      const error = new Error(extractErrorMessage(payload, `Upload failed: ${xhr.status}`));
      error.status = xhr.status;
      error.payload = payload;
      reject(error);
    };

    xhr.onerror = () => {
      const error = new Error('Network error while uploading video.');
      error.status = 0;
      reject(error);
    };

    xhr.send(formData);
  });
}

export async function getMapEvents(bounds, category, options = {}) {
  const response = await request('/videos/map', {
    params: {
      min_lat: bounds.minLat,
      max_lat: bounds.maxLat,
      min_lng: bounds.minLng,
      max_lng: bounds.maxLng,
      category,
      zoom: options.zoom,
      include_cluster_key: options.includeClusterKey ?? true,
    },
  });

  return {
    events: normalizeFeatureCollection(response),
    meta: response.meta || {},
  };
}

export async function getNearbyEvents(lat, lng, radius, options = {}) {
  const response = await request('/videos/near', {
    params: {
      lat,
      lng,
      radius_km: radius,
      zoom: options.zoom,
      include_cluster_key: options.includeClusterKey ?? true,
    },
  });

  return (response.data || []).map(normalizeEvent);
}

export async function getCityEvents(city, radius, options = {}) {
  const response = await request('/videos/city', {
    params: {
      city,
      radius_km: radius,
      zoom: options.zoom,
      include_cluster_key: options.includeClusterKey ?? true,
    },
  });

  return (response.data || []).map(normalizeEvent);
}

export async function getLiveEvents(options = {}) {
  const response = await request('/videos/live', {
    params: {
      all: options.all,
      minutes: options.minutes,
    },
  });

  return (response.data || []).map(normalizeEvent);
}

export async function getVideoDetails(videoId) {
  const response = await request(`/videos/${videoId}`);
  return normalizeVideoDetails(response.data || {});
}

export async function voteForVideo(videoId, voteType, token) {
  const response = await request(`/videos/${videoId}/vote`, {
    method: 'POST',
    body: JSON.stringify({ vote_type: voteType }),
    includeJson: true,
    token,
  });

  return response;
}

export async function addVideoComment(videoId, comment, token) {
  const response = await request(`/videos/${videoId}/comment`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
    includeJson: true,
    token,
  });

  return response;
}
