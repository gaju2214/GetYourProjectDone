import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  withCredentials: true,
});

// Attach Authorization header with appropriate token
api.interceptors.request.use(
  (config) => {
    try {
      // Do not overwrite if Authorization header is already explicitly set (case-insensitive)
      const hasAuth = config.headers?.Authorization || config.headers?.authorization;
      if (!hasAuth) {
        let token = null;

        // If requesting admin routes, prioritize adminToken
        if (config.url && config.url.includes('/api/admin')) {
          token = localStorage.getItem('adminToken') || localStorage.getItem('token');
        } else {
          // Regular user customer routes MUST use user token
          token = localStorage.getItem('token');
        }

        if (token && token !== 'null' && token !== 'undefined' && token !== '""') {
          config.headers = config.headers || {};
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch (err) {
      // Ignore localStorage access errors
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle expired or invalid tokens cleanly
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.response?.data?.error === 'Invalid or expired token') {
      try {
        // Clear invalid token so user doesn't get stuck in a broken state
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      } catch (e) {}
    }
    return Promise.reject(error);
  }
);

export default api;
