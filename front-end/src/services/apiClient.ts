import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8082/api/v1';

const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
       if (!error.config.url?.includes('/auth/login')) {
           window.dispatchEvent(new Event('auth_logout'));
       }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
