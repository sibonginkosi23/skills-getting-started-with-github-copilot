import apiClient from './client';

export const listProfiles = async () => {
  const response = await apiClient.get('/profiles');
  return response.data;
};

export const updateProfile = async (profileId, updates) => {
  const response = await apiClient.patch(`/profiles/${profileId}`, updates);
  return response.data;
};
