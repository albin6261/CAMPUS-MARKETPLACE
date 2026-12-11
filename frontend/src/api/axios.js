import axios from 'axios';

export const BACKEND_ORIGIN =
  import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || `${BACKEND_ORIGIN}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function resolveAssetUrl(assetPath) {
  if (!assetPath) return '';
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  return `${BACKEND_ORIGIN}${assetPath.startsWith('/') ? assetPath : `/${assetPath}`}`;
}

export function getStoredToken() {
  return localStorage.getItem('cm_token') || sessionStorage.getItem('cm_token');
}

export function setStoredToken(token, rememberMe = true) {
  localStorage.removeItem('cm_token');
  sessionStorage.removeItem('cm_token');
  if (rememberMe) {
    localStorage.setItem('cm_token', token);
  } else {
    sessionStorage.setItem('cm_token', token);
  }
}

export function clearStoredToken() {
  localStorage.removeItem('cm_token');
  sessionStorage.removeItem('cm_token');
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
