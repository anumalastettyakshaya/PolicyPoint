// Adapter for Member A (feature/backend-database) — Official 15 Advisors & 2,201 Slots
import { apiRequest } from './apiClient';

export const advisoryAdapter = {
  async getAdvisors(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/advisors${params ? `?${params}` : ''}`);
  },
  async getAdvisorSlots(advisorId, date) {
    const params = new URLSearchParams({ ...(date ? { date } : {}) }).toString();
    return apiRequest(`/advisors/${advisorId}/slots${params ? `?${params}` : ''}`);
  },
  async bookConsultation(bookingPayload) {
    // Prevents double-booking server-side; returns { bookingReference, advisor, slot, nextSteps }
    return apiRequest('/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingPayload),
    });
  },
  async submitFeedback(feedbackPayload) {
    return apiRequest('/bookings/feedback', {
      method: 'POST',
      body: JSON.stringify(feedbackPayload),
    });
  },
};
