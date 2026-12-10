// Small fetch wrapper for the Grocery Fresh Mart REST API.
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const tokens = {
  user: () => localStorage.getItem('gfm_token'),
  admin: () => localStorage.getItem('gfm_admin_token'),
  setUser: (t) => (t ? localStorage.setItem('gfm_token', t) : localStorage.removeItem('gfm_token')),
  setAdmin: (t) => (t ? localStorage.setItem('gfm_admin_token', t) : localStorage.removeItem('gfm_admin_token')),
};

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

async function request(method, path, { body, auth = 'user', params } = {}) {
  const url = new URL(`${BASE}/api${path}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) url.searchParams.set(k, v);
    });
  }
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = auth === 'admin' ? tokens.admin() : auth === 'user' ? tokens.user() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new CustomEvent('gfm:unauthorized', { detail: auth }));
    throw new ApiError(res.status, data.message || 'Request failed', data.errors);
  }
  return data;
}

export const api = {
  get: (path, opts) => request('GET', path, opts),
  post: (path, body, opts) => request('POST', path, { ...opts, body }),
  put: (path, body, opts) => request('PUT', path, { ...opts, body }),
  patch: (path, body, opts) => request('PATCH', path, { ...opts, body }),
  del: (path, opts) => request('DELETE', path, opts),
};
