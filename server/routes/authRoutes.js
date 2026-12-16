import { Router } from 'express';
import { createClient } from '@supabase/supabase-js';

const router = Router();

function getPublicClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw Object.assign(new Error('SUPABASE_URL or SUPABASE_ANON_KEY missing on server.'), { status: 500 });
  }
  return createClient(url, anonKey, { auth: { persistSession: false } });
}

router.post('/signup', async (req, res, next) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const supabase = getPublicClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name || email.split('@')[0] } },
    });
    if (error) return res.status(400).json({ message: error.message });

    res.status(201).json({
      user: data.user
        ? { id: data.user.id, email: data.user.email, name: data.user.user_metadata?.full_name || name || email.split('@')[0] }
        : null,
      session: data.session,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const supabase = getPublicClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return res.status(401).json({ message: error.message });

    res.json({
      user: { id: data.user.id, email: data.user.email, name: data.user.user_metadata?.full_name || email.split('@')[0] },
      session: data.session,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req, res) => {
  res.json({ success: true });
});

export default router;
