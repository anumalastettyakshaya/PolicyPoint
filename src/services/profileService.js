import { supabase } from '../lib/supabaseClient.js';

function mapRowToContract(row, goals = []) {
  return {
    id: row.id,
    userId: row.user_id,
    age: row.age,
    gender: row.gender,
    smoker: row.smoker,
    annualIncome: Number(row.annual_income),
    monthlyExpenses: Number(row.monthly_expenses),
    dependantsCount: row.dependants_count,
    existingLifeCover: Number(row.existing_life_cover),
    outstandingLoans: Number(row.outstanding_loans),
    usableSavings: Number(row.usable_savings),
    desiredTenure: row.desired_tenure,
    affordableMonthlyPremium: Number(row.affordable_monthly_premium),
    paymentFrequency: row.payment_frequency,
    saveConsent: row.save_consent,
    goals: goals.map((g) => ({
      id: g.id,
      goalName: g.goal_name,
      targetAmount: Number(g.target_amount),
      targetYears: g.target_years,
    })),
    updatedAt: row.updated_at,
  };
}

export const profileService = {
  async saveOrUpdateProfile(userId, payload) {
    if (!payload.saveConsent) {
      return { saved: false, sessionOnly: true, profile: { ...payload, saveConsent: false } };
    }
    if (!userId) throw new Error('Authentication required to persist profile when saveConsent is true.');
    if (!supabase) throw new Error('Supabase client is not configured.');

    const dbPayload = {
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

    const { data: profileRow, error } = await supabase
      .from('user_profiles')
      .upsert(dbPayload, { onConflict: 'user_id' })
      .select()
      .single();

    if (error) throw error;

    let goalRows = [];
    if (Array.isArray(payload.goals)) {
      await supabase.from('user_profile_goals').delete().eq('profile_id', profileRow.id);
      if (payload.goals.length > 0) {
        const goalsToInsert = payload.goals.map((g) => ({
          profile_id: profileRow.id,
          goal_name: g.goalName,
          target_amount: Number(g.targetAmount || 0),
          target_years: Number(g.targetYears || 1),
        }));
        const { data: insertedGoals, error: goalsErr } = await supabase
          .from('user_profile_goals')
          .insert(goalsToInsert)
          .select();
        if (goalsErr) throw goalsErr;
        goalRows = insertedGoals || [];
      }
    }

    return { saved: true, sessionOnly: false, profile: mapRowToContract(profileRow, goalRows) };
  },

  async getProfile(userId) {
    if (!supabase) throw new Error('Supabase client is not configured.');
    const { data: profileRow, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!profileRow) return null;

    const { data: goalRows, error: goalsErr } = await supabase
      .from('user_profile_goals')
      .select('*')
      .eq('profile_id', profileRow.id);

    if (goalsErr) throw goalsErr;
    return mapRowToContract(profileRow, goalRows || []);
  },

  async deleteProfile(userId) {
    if (!supabase) throw new Error('Supabase client is not configured.');
    const { error } = await supabase.from('user_profiles').delete().eq('user_id', userId);
    if (error) throw error;
    return { deleted: true, userId };
  },
};
