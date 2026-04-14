import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (res) => {
    // If your backend returns the raw object, return res.data
    // If your backend is already sending data directly, this stays safe
    return res.data || res;
  },
  (err) => {
    const msg = err.response?.data?.error || err.response?.data?.message || err.message || 'Request failed';
    return Promise.reject(new Error(msg));
  }
);

export const predictFuel = (data) => api.post('/trips/predict', data);
export const saveTrip    = (data) => api.post('/trips', data);
export const getTrips    = ()     => api.get('/trips');
export const getTripStats = ()    => api.get('/trips/stats');

export default api;