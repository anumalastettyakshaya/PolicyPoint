import { Router } from 'express';
import { getServerSupabaseAdmin } from '../../src/lib/supabaseClient.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const supabase = getServerSupabaseAdmin();
    let query = supabase.from('advisors').select('*').order('rating', { ascending: false });

    if (req.query.language) query = query.contains('languages', [req.query.language]);
    if (req.query.specialisation) query = query.contains('specialisations', [req.query.specialisation]);
    if (req.query.mode) query = query.contains('consultation_modes', [req.query.mode]);

    const { data, error } = await query;
    if (error) return res.status(400).json({ message: error.message });

    const advisors = (data || []).map((row) => ({
      advisorId: row.advisor_id,
      name: row.advisor_name,
      languages: row.languages,
      specialization: (row.specialisations || []).join(', '),
      specialisations: row.specialisations,
      mode: (row.consultation_modes || []).join(' / '),
      consultationModes: row.consultation_modes,
      yearsExperience: row.years_experience,
      rating: Number(row.rating),
      reviewCount: row.review_count,
      workingDays: row.working_days,
      shiftStart: row.shift_start,
      shiftEnd: row.shift_end,
      lunchBreak: row.lunch_break,
    }));

    res.json({ advisors });
  } catch (err) {
    next(err);
  }
});

router.get('/:advisorId/slots', async (req, res, next) => {
  try {
    const supabase = getServerSupabaseAdmin();
    let query = supabase
      .from('advisor_slots')
      .select('*')
      .eq('advisor_id', req.params.advisorId)
      .order('slot_start', { ascending: true });

    if (req.query.date) {
      query = query.gte('slot_start', `${req.query.date}T00:00:00Z`).lte('slot_start', `${req.query.date}T23:59:59Z`);
    }

    const { data, error } = await query;
    if (error) return res.status(400).json({ message: error.message });

    const slots = (data || []).map((s) => {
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

    res.json({ slots });
  } catch (err) {
    next(err);
  }
});

export default router;
