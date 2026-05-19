import apiClient from './client';

export const applyForJob = async (jobId, files) => {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });

  const response = await apiClient.post(`/jobs/${jobId}/apply`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const listApplications = async () => {
  const response = await apiClient.get('/applications');
  return response.data;
};

export const getApplication = async (appId) => {
  const response = await apiClient.get(`/applications/${appId}`);
  return response.data;
};

export const updateApplicationStatus = async (appId, status) => {
  const response = await apiClient.patch(`/applications/${appId}/status`, {
    status,
  });
  return response.data;
};
