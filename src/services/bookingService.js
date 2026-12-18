import { supabase } from '../lib/supabaseClient.js';
import { apiRequest } from './apiClient.js';

export const bookingService = {
  async createBooking({ advisorId, slotId, customerName, customerEmail, userId = null, consultationMode = null }) {
    return apiRequest('/bookings', {
      method: 'POST',
      body: JSON.stringify({
        advisorId,
        slotId,
        customerName,
        customerEmail,
        userId,
        consultationMode,
      }),
    });
  },

  async cancelBooking({ bookingReference, customerEmail }) {
    return apiRequest('/bookings/cancel', {
      method: 'POST',
      body: JSON.stringify({ bookingReference, customerEmail }),
    });
  },

  async getUserBookings(userId) {
    if (!supabase) throw new Error('Supabase client is not configured.');
    const { data, error } = await supabase
      .from('bookings')
      .select('*, advisors(advisor_name, specialisations, consultation_modes), advisor_slots(slot_start, slot_end)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async submitVerifiedFeedback({ bookingReference, advisorId, rating, comment, userId = null }) {
    if (!supabase) throw new Error('Supabase client is not configured.');
    const { data, error } = await supabase
      .from('consultation_feedback')
      .insert({
        booking_reference: bookingReference,
        advisor_id: advisorId,
        user_id: userId,
        rating: Number(rating),
        comment: comment || '',
        verified_consultation: true,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};
