import { normalizeProfile } from '../src/engine/profile.js';
/** Small hand-checkable fictional profile. Override any field per test. */
export function makeProfile(over = {}) {
  return normalizeProfile({
    profile_id: 'TEST-1', age: 30, gender: 'male', residency_status: 'resident', employment_type: 'salaried_private',
    annual_income_inr: 1000000, expected_income_growth_pct: 0, monthly_household_expenses_inr: 30000,
    dependents: { spouse: null, children: [], parents: [] }, liabilities: [],
    existing_life_cover: { employer_group_inr: 0, individual_inr: 0 },
    savings_and_investments: { liquid_savings_inr: 0, market_investments_inr: 0, retirement_savings_inr: 0 }, goals: [],
    health: { smoker_status: 'non_smoker', bmi: 23, conditions: [] },
    preferences: { risk_appetite: 'medium', monthly_premium_budget_inr: 2000, preferred_policy_term_years: null, preferred_language: 'English' },
    profile_date: '2026-10-01', ...over,
  });
}
