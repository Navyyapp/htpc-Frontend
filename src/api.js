import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hptc_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Expired / invalid session: clear it and send the person to login (not for failed login calls).
    const isAuthCall = error.config?.url?.startsWith('/auth');
    if (error.response?.status === 401 && !isAuthCall && localStorage.getItem('hptc_token')) {
      localStorage.removeItem('hptc_token');
      if (window.location.pathname.startsWith('/dashboard')) window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

export const errorMessage = (error, fallback) => {
  if (error.code === 'ERR_NETWORK') return 'Cannot reach the server. Check your internet connection or the API address.';
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  return error.response?.data?.message || fallback;
};

export default api;
