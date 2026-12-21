import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

let accessToken = null;
let refreshPromise = null;
let onAuthExpired = null;

export const api = axios.create({ baseURL, withCredentials: true, timeout: 45000 });

// A bare client (no interceptors) used only for token refresh to avoid loops.
const rawClient = axios.create({ baseURL, withCredentials: true, timeout: 30000 });

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

export function setAuthExpiredHandler(handler) {
  onAuthExpired = handler;
}

/** Single-flight refresh: concurrent 401s share one refresh request. */
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = rawClient
      .post('/auth/refresh')
      .then((response) => {
        const data = response.data?.data;
        setAccessToken(data?.accessToken);
        return data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.request.use((config) => {
  if (accessToken && !config.skipAuth) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthEndpoint = original?.url?.startsWith('/auth/');

    if (status === 401 && original && !original._retry && !original.skipAuth && !isAuthEndpoint) {
      original._retry = true;
      try {
        const session = await refreshSession();
        if (!session?.accessToken) throw new Error('Session expired');
        original.headers.Authorization = `Bearer ${session.accessToken}`;
        return api(original);
      } catch (refreshError) {
        setAccessToken(null);
        if (onAuthExpired) onAuthExpired();
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
