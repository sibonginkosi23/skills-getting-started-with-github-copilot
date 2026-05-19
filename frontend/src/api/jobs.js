import apiClient from './client';

export const listJobs = async () => {
  const response = await apiClient.get('/jobs');
  return response.data;
};

export const listAllJobs = async () => {
  const response = await apiClient.get('/jobs/all');
  return response.data;
};

export const getJob = async (jobId) => {
  const response = await apiClient.get(`/jobs/${jobId}`);
  return response.data;
};

export const createJob = async (title, description, required_documents, deadline = null) => {
  const response = await apiClient.post('/jobs', {
    title,
    description,
    required_documents,
    deadline,
  });
  return response.data;
};

export const updateJob = async (jobId, title, description, required_documents, deadline = null) => {
  const response = await apiClient.put(`/jobs/${jobId}`, {
    title,
    description,
    required_documents,
    deadline,
  });
  return response.data;
};

export const toggleJob = async (jobId) => {
  const response = await apiClient.patch(`/jobs/${jobId}/toggle`);
  return response.data;
};

export const deleteJob = async (jobId) => {
  await apiClient.delete(`/jobs/${jobId}`);
};
