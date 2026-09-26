import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
  withCredentials: true,
});

// Attach Authorization header with token from localStorage, prioritizing user token for customer endpoints
api.interceptors.request.use(
  (config) => {
    try {
      const url = config.url || '';
      const isAdminRoute = url.includes('/api/admin');
      const token = isAdminRoute
        ? (localStorage.getItem('adminToken') || localStorage.getItem('token'))
        : (localStorage.getItem('token') || localStorage.getItem('adminToken'));

      if (token && (!config.headers || !config.headers.Authorization)) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      // Ignore localStorage errors
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
