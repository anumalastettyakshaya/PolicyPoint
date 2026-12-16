import { supabase } from '../lib/supabaseClient.js';

export const bookingService = {
  async createBooking({ advisorId, slotId, customerName, customerEmail, userId = null, consultationMode = null }) {
    if (!supabase) throw new Error('Supabase client is not configured.');
    const { data, error } = await supabase.rpc('book_advisor_slot', {
      p_advisor_id: advisorId,
      p_slot_id: slotId,
      p_customer_name: customerName,
      p_customer_email: customerEmail,
      p_user_id: userId,
      p_consultation_mode: consultationMode,
    });

    if (error) {
      if (error.message?.includes('SLOT_ALREADY_BOOKED')) {
        throw new Error('This consultation slot was just booked by another user. Please pick a different slot.');
      }
      throw error;
    }
    return data;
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
