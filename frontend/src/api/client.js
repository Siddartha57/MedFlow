import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('medflow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('medflow_token');
      localStorage.removeItem('medflow_user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  doctorRegister: (data) => api.post('/api/auth/doctors/register', data),
  doctorLogin: (data) => api.post('/api/auth/doctors/login', data),
  patientRequestOTP: (email) => api.post('/api/auth/patients/request-otp', { email }),
  patientVerifyOTP: (data) => api.post('/api/auth/patients/verify-otp', data),
};

// Patients
export const patientAPI = {
  getProfile: () => api.get('/api/patients/me'),
  updateProfile: (data) => api.patch('/api/patients/me', data),
  getHistory: () => api.get('/api/patients/me/history'),
  updateHistory: (data) => api.put('/api/patients/me/history', data),
  getNotifications: () => api.get('/api/patients/me/notifications'),
};

// Doctors
export const doctorAPI = {
  list: (specialization) => api.get('/api/doctors', { params: { specialization } }),
  getProfile: () => api.get('/api/doctors/me'),
  updateProfile: (data) => api.patch('/api/doctors/me', data),
  getQueue: () => api.get('/api/doctors/me/queue'),
  createSlot: (data) => api.post('/api/doctors/me/availability', data),
  deleteSlot: (slotId) => api.delete(`/api/doctors/me/availability/${slotId}`),
  getAvailability: (doctorId) => api.get(`/api/doctors/${doctorId}/availability`),
};

// Appointments
export const appointmentAPI = {
  book: (data) => api.post('/api/appointments', data),
  list: () => api.get('/api/appointments'),
  get: (id) => api.get(`/api/appointments/${id}`),
  updateStatus: (id, status) => api.patch(`/api/appointments/${id}/status`, { status }),
};

// Diagnostics
export const diagnosticAPI = {
  order: (data) => api.post('/api/diagnostic-tests', data),
  list: () => api.get('/api/diagnostic-tests'),
};

// Reports
export const reportAPI = {
  list: () => api.get('/api/reports'),
  upload: (formData) => api.post('/api/reports/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  get: (id) => api.get(`/api/reports/${id}`),
  file: (id) => api.get(`/api/reports/${id}/file`, { responseType: 'blob' }),
  analyze: (id) => api.post(`/api/reports/${id}/analyze`),
  clinicalSummary: (id) => api.get(`/api/reports/${id}/clinical-summary`),
};

// Prescriptions
export const prescriptionAPI = {
  create: (data) => api.post('/api/prescriptions', data),
  list: () => api.get('/api/prescriptions'),
  get: (id) => api.get(`/api/prescriptions/${id}`),
  downloadPDF: (id) => api.get(`/api/prescriptions/${id}/pdf`, { responseType: 'blob' }),
};

// Follow-ups
export const followupAPI = {
  create: (data) => api.post('/api/followups', data),
  list: () => api.get('/api/followups'),
  update: (id, data) => api.patch(`/api/followups/${id}`, data),
};

// Agents
export const agentAPI = {
  triage: (symptoms) => api.post('/api/agents/triage', { symptoms }),
  consultation: (data) => api.post('/api/agents/consultation', data),
  getLogs: (appointmentId) => api.get(`/api/agents/logs/${appointmentId}`),
};

export default api;
