import { supabase } from '../lib/supabaseClient.js';

function mapAdvisorRow(row) {
  return {
    advisorId: row.advisor_id,
    name: row.advisor_name,
    languages: row.languages || [],
    specialization: Array.isArray(row.specialisations) ? row.specialisations.join(', ') : row.specialisations,
    specialisations: row.specialisations || [],
    mode: Array.isArray(row.consultation_modes) ? row.consultation_modes.join(' / ') : row.consultation_modes,
    consultationModes: row.consultation_modes || [],
    yearsExperience: row.years_experience,
    rating: Number(row.rating),
    reviewCount: row.review_count,
    workingDays: row.working_days,
    shiftStart: row.shift_start,
    shiftEnd: row.shift_end,
    lunchBreak: row.lunch_break,
    email: row.email,
  };
}

export const advisorService = {
  async listAdvisors(filters = {}) {
    if (!supabase) throw new Error('Supabase client is not configured.');
    let query = supabase.from('advisors').select('*').order('rating', { ascending: false });

    if (filters.language) query = query.contains('languages', [filters.language]);
    if (filters.specialisation) query = query.contains('specialisations', [filters.specialisation]);
    if (filters.mode) query = query.contains('consultation_modes', [filters.mode]);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapAdvisorRow);
  },

  async getAdvisorSlots(advisorId, date = null) {
    if (!supabase) throw new Error('Supabase client is not configured.');
    let query = supabase
      .from('advisor_slots')
      .select('*')
      .eq('advisor_id', advisorId)
      .order('slot_start', { ascending: true });

    if (date) {
      query = query.gte('slot_start', `${date}T00:00:00Z`).lte('slot_start', `${date}T23:59:59Z`);
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map((s) => {
      const startIso = new Date(s.slot_start).toISOString();
      const endIso = new Date(s.slot_end).toISOString();
      return {
        slotId: s.slot_id,
        advisorId: s.advisor_id,
        date: startIso.slice(0, 10),
        timeRange: `${startIso.slice(11, 16)} - ${endIso.slice(11, 16)}`,
        slotStart: s.slot_start,
        slotEnd: s.slot_end,
        status: s.status,
        isBooked: s.status === 'booked',
      };
    });
  },
};
