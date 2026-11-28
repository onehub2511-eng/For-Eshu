import './config.js';
const configured = (window.FOR_ESHU_API_BASE || '').trim().replace(/\/$/, '');
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const base = configured || (local ? location.origin : '');
let csrfToken = null;

async function request(path, { method = 'GET', body, headers = {}, credentials = 'include' } = {}) {
  const upper = method.toUpperCase();
  const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(upper);
  if (mutating && !csrfToken && !path.endsWith('/auth/login')) {
    try {
      const tokenResponse = await request('/api/auth/csrf', { method: 'GET' });
      csrfToken = tokenResponse.data?.csrfToken || null;
    } catch { /* The server will return an actionable authorization error if no session exists. */ }
  }
  const finalHeaders = { Accept: 'application/json', ...headers };
  let payload = body;
  if (body && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  if (mutating && csrfToken) finalHeaders['X-CSRF-Token'] = csrfToken;
  let response;
  try {
    response = await fetch(`${base}${path}`, { method: upper, headers: finalHeaders, body: payload, credentials, cache: 'no-store' });
  } catch {
    throw new Error('Could not reach the private server. Check the connection and API URL.');
  }
  let result = {};
  const type = response.headers.get('content-type') || '';
  if (type.includes('application/json')) result = await response.json().catch(() => ({}));
  if (!response.ok || result.ok === false) {
    const error = new Error(result.error?.message || `Request failed (${response.status}).`);
    error.status = response.status;
    if (response.status === 401) csrfToken = null;
    throw error;
  }
  if (result.data?.csrfToken) csrfToken = result.data.csrfToken;
  return result;
}

export const API = {
  base,
  get: path => request(`/api${path}`),
  post: (path, body) => request(`/api${path}`, { method: 'POST', body }),
  patch: (path, body) => request(`/api${path}`, { method: 'PATCH', body }),
  delete: path => request(`/api${path}`, { method: 'DELETE' }),
  upload: (path, formData) => request(`/api${path}`, { method: 'POST', body: formData }),
  login: async credentials => {
    const result = await request('/api/auth/login', { method: 'POST', body: credentials });
    csrfToken = result.data?.csrfToken || null;
    return result;
  },
  logout: async () => { const result = await request('/api/auth/logout', { method: 'POST', body: {} }); csrfToken = null; return result; },
  me: () => request('/api/auth/me'),
  imageUrl: id => `${base}/api/memories/${encodeURIComponent(id)}/photo`,
  collectionPhotoUrl: id => `${base}/api/collection-photos/${encodeURIComponent(id)}`
};
