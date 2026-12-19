import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedCallback = fn;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthCheck = url.includes('/auth/me') || url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthCheck && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }

    const message =
      error.response?.data?.error?.message ||
      error.message ||
      'Something went wrong while contacting the server.';

    const details = error.response?.data?.error?.details || null;
    const normalized = new Error(message);
    normalized.status = status;
    normalized.code = error.response?.data?.error?.code || 'REQUEST_FAILED';
    normalized.details = details;
    return Promise.reject(normalized);
  }
);

export default api;
