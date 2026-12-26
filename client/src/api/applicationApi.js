import api from './axios';

export async function fetchApplications(params = {}) {
  const { data } = await api.get('/applications', { params });
  return data.data;
}

export async function fetchApplicationStats() {
  const { data } = await api.get('/applications/stats');
  return data.data;
}

export async function fetchApplicationById(id) {
  const { data } = await api.get(`/applications/${id}`);
  return data.data.application;
}

export async function createApplication(payload) {
  const { data } = await api.post('/applications', payload);
  return data.data.application;
}

export async function updateApplication(id, payload) {
  const { data } = await api.put(`/applications/${id}`, payload);
  return data.data.application;
}

export async function deleteApplication(id) {
  const { data } = await api.delete(`/applications/${id}`);
  return data.data;
}
