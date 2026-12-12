import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' }
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('resumatch_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Extract a readable message from Axios error responses.
 */
export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}

export const authApi = {
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data)
};

export const resumeApi = {
  list: () => apiClient.get('/resumes').then((r) => r.data),
  getById: (id) => apiClient.get(`/resumes/${id}`).then((r) => r.data),
  create: (payload) => apiClient.post('/resumes', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/resumes/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/resumes/${id}`).then((r) => r.data)
};

export const analysisApi = {
  analyzeAts: (payload) => apiClient.post('/analyze', payload).then((r) => r.data),
  matchJob: (payload) => apiClient.post('/match', payload).then((r) => r.data),
  history: () => apiClient.get('/analysis/history').then((r) => r.data)
};
