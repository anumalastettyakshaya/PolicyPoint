import { Router } from 'express';
import { getServerSupabaseAdmin } from '../../src/lib/supabaseClient.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const payload = req.body;
    if (!payload.saveConsent) {
      return res.status(200).json({ saved: false, sessionOnly: true, data: { ...payload, saveConsent: false } });
    }

    const userId = payload.userId || req.headers['x-user-id'];
    if (!userId) return res.status(401).json({ message: 'Authenticated userId is required to save profile.' });

    const supabase = getServerSupabaseAdmin();
    const dbRow = {
      user_id: userId,
      age: Number(payload.age),
      gender: payload.gender,
      smoker: Boolean(payload.smoker),
      annual_income: Number(payload.annualIncome || 0),
      monthly_expenses: Number(payload.monthlyExpenses || 0),
      dependants_count: Number(payload.dependantsCount || 0),
      existing_life_cover: Number(payload.existingLifeCover || 0),
      outstanding_loans: Number(payload.outstandingLoans || 0),
      usable_savings: Number(payload.usableSavings || 0),
      desired_tenure: Number(payload.desiredTenure || 20),
      affordable_monthly_premium: Number(payload.affordableMonthlyPremium || 0),
      payment_frequency: payload.paymentFrequency || 'Annual',
      save_consent: true,
      updated_at: new Date().toISOString(),
    };

    const { data: savedProfile, error } = await supabase
      .from('user_profiles')
      .upsert(dbRow, { onConflict: 'user_id' })
      .select()
      .single();

    if (error) return res.status(400).json({ message: error.message });

    let savedGoals = [];
    if (Array.isArray(payload.goals)) {
      await supabase.from('user_profile_goals').delete().eq('profile_id', savedProfile.id);
      if (payload.goals.length > 0) {
        const goalRows = payload.goals.map((g) => ({
          profile_id: savedProfile.id,
          goal_name: g.goalName,
          target_amount: Number(g.targetAmount || 0),
          target_years: Number(g.targetYears || 1),
        }));
        const { data: gData, error: gErr } = await supabase.from('user_profile_goals').insert(goalRows).select();
        if (gErr) return res.status(400).json({ message: gErr.message });
        savedGoals = gData || [];
      }
    }

    res.status(201).json({ saved: true, sessionOnly: false, profile: savedProfile, goals: savedGoals });
  } catch (err) {
    next(err);
  }
});

router.get('/:userId', async (req, res, next) => {
  try {
    const supabase = getServerSupabaseAdmin();
    const { data: profile, error } = await supabase.from('user_profiles').select('*').eq('user_id', req.params.userId).maybeSingle();
    if (error) return res.status(400).json({ message: error.message });
    if (!profile) return res.status(404).json({ message: 'No saved profile found for user.' });

    const { data: goals } = await supabase.from('user_profile_goals').select('*').eq('profile_id', profile.id);

    res.json({
      age: profile.age,
      gender: profile.gender,
      smoker: profile.smoker,
      annualIncome: Number(profile.annual_income),
      monthlyExpenses: Number(profile.monthly_expenses),
      dependantsCount: profile.dependants_count,
      existingLifeCover: Number(profile.existing_life_cover),
      outstandingLoans: Number(profile.outstanding_loans),
      usableSavings: Number(profile.usable_savings),
      desiredTenure: profile.desired_tenure,
      affordableMonthlyPremium: Number(profile.affordable_monthly_premium),
      paymentFrequency: profile.payment_frequency,
      saveConsent: profile.save_consent,
      goals: (goals || []).map((g) => ({
        goalName: g.goal_name,
        targetAmount: Number(g.target_amount),
        targetYears: g.target_years,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:userId', async (req, res, next) => {
  try {
    const supabase = getServerSupabaseAdmin();
    const { error } = await supabase.from('user_profiles').delete().eq('user_id', req.params.userId);
    if (error) return res.status(400).json({ message: error.message });
    res.json({ deleted: true, userId: req.params.userId });
  } catch (err) {
    next(err);
  }
});

export default router;
