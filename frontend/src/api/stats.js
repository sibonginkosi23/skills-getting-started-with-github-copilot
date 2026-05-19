import apiClient from './client';

export const getAdminStats = async () => {
  const response = await apiClient.get('/admin/stats');
  return response.data;
};
