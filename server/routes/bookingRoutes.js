import { Router } from 'express';
import { getServerSupabaseAdmin } from '../../src/lib/supabaseClient.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const { advisorId, slotId, customerName, customerEmail, userId, consultationMode } = req.body;
    if (!advisorId || !slotId || !customerName || !customerEmail) {
      return res.status(400).json({ message: 'advisorId, slotId, customerName, and customerEmail are required.' });
    }

    const supabase = getServerSupabaseAdmin();
    const { data, error } = await supabase.rpc('book_advisor_slot', {
      p_advisor_id: advisorId,
      p_slot_id: slotId,
      p_customer_name: customerName,
      p_customer_email: customerEmail,
      p_user_id: userId || null,
      p_consultation_mode: consultationMode || null,
    });

    if (error) {
      if (error.message?.includes('SLOT_ALREADY_BOOKED')) {
        return res.status(409).json({ message: 'Slot already booked. Please select another available consultation slot.' });
      }
      if (error.message?.includes('SLOT_NOT_FOUND')) {
        return res.status(404).json({ message: 'Advisor or slot not found.' });
      }
      return res.status(400).json({ message: error.message });
    }

    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/user/:userId', async (req, res, next) => {
  try {
    const supabase = getServerSupabaseAdmin();
    const { data, error } = await supabase
      .from('bookings')
      .select('*, advisors(advisor_name, specialisations, consultation_modes), advisor_slots(slot_start, slot_end)')
      .eq('user_id', req.params.userId)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ message: error.message });
    res.json({ bookings: data || [] });
  } catch (err) {
    next(err);
  }
});

router.post('/feedback', async (req, res, next) => {
  try {
    const { bookingReference, advisorId, rating, comment, userId } = req.body;
    if (!bookingReference || !advisorId || !rating) {
      return res.status(400).json({ message: 'bookingReference, advisorId, and rating are required for verified feedback.' });
    }

    const supabase = getServerSupabaseAdmin();
    const { data: booking, error: bErr } = await supabase
      .from('bookings')
      .select('booking_reference, advisor_id')
      .eq('booking_reference', bookingReference)
      .maybeSingle();

    if (bErr || !booking) {
      return res.status(403).json({ message: 'Verified booking reference not found. Only confirmed consultations can submit reviews.' });
    }

    const { data, error } = await supabase
      .from('consultation_feedback')
      .insert({
        booking_reference: bookingReference,
        advisor_id: advisorId,
        user_id: userId || null,
        rating: Number(rating),
        comment: comment || '',
        verified_consultation: true,
      })
      .select()
      .single();

    if (error) return res.status(400).json({ message: error.message });
    res.status(201).json({ feedback: data });
  } catch (err) {
    next(err);
  }
});

export default router;
