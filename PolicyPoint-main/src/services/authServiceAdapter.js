// Adapter for Member A (feature/backend-database)
// Expected files from Member A: src/services/authService.js & src/services/profileService.js
import { apiRequest } from './apiClient';

export const authAdapter = {
  async login(credentials) {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },
  async signup(payload) {
    return apiRequest('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async logout() {
    return apiRequest('/auth/logout', { method: 'POST' });
  },
  async saveProfile(profilePayload) {
    if (!profilePayload.saveConsent) {
      // Per BFSI-02 rule: Do Not Save must not write to persistent database
      return { saved: false, sessionOnly: true, data: profilePayload };
    }
    return apiRequest('/profiles', {
      method: 'POST',
      body: JSON.stringify(profilePayload),
    });
  },
  async getSavedProfile(userId) {
    return apiRequest(`/profiles/${userId}`);
  },
  async deleteSavedProfile(userId) {
    return apiRequest(`/profiles/${userId}`, { method: 'DELETE' });
  },
};
