import { Router } from 'express';
import { getServerSupabaseAdmin } from '../../src/lib/supabaseClient.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const supabase = getServerSupabaseAdmin();
    const { data, error } = await supabase.from('products').select('*').order('product_id');
    if (error) return res.status(400).json({ message: error.message });
    res.json({ products: data || [] });
  } catch (err) {
    next(err);
  }
});

export default router;
