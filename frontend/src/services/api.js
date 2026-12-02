const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export function getApiOrigin() {
  return API_BASE.replace(/\/api\/?$/, '');
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('resqcloud_token');
  const headers = {
    ...(options.body && !(options.body instanceof FormData) && !(options.body instanceof Blob)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message = typeof data === 'object' && data?.error ? data.error : `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.details = data?.details;
    throw err;
  }

  return data;
}

export async function uploadEvidenceFile(file) {
  const presign = await apiRequest('/uploads/presign', {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, contentType: file.type || 'image/jpeg' }),
  });

  const targetUrl = presign.uploadUrl.startsWith('/')
    ? `${getApiOrigin()}${presign.uploadUrl}`
    : presign.uploadUrl;

  const putRes = await fetch(targetUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'image/jpeg' },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error('Failed to upload evidence image');
  }

  return presign.fileUrl.startsWith('/') ? `${getApiOrigin()}${presign.fileUrl}` : presign.fileUrl;
}
