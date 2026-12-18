export function normalizeApiBaseUrl(configuredBase = '/api') {
  const raw = String(configuredBase ?? '').trim().replace(/\/+$/, '') || '/api';
  if (/^https?:\/\//i.test(raw)) {
    const url = new URL(raw);
    const path = url.pathname.replace(/\/+$/, '');
    url.pathname = !path ? '/api' : path.endsWith('/api') ? path : `${path}/api`;
    return url.toString().replace(/\/$/, '');
  }
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return path.toLowerCase().endsWith('/api') ? path : `${path}/api`;
}

const BASE_URL = normalizeApiBaseUrl(import.meta.env?.VITE_API_BASE_URL);

export async function apiRequest(endpoint, options = {}) {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${BASE_URL}${normalizedEndpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const errPayload = await response.json().catch(() => ({}));
    const message = errPayload.message
      || `PolicyPoint API returned HTTP ${response.status} for ${normalizedEndpoint}. Check that the API service is running and configured with its /api base path.`;
    const error = new Error(message);
    error.status = response.status;
    error.endpoint = normalizedEndpoint;
    error.code = errPayload.code;
    throw error;
  }
  return response.json();
}
