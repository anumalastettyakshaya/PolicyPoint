// Profile normalisation + validation.
// Canonical profile shape = organiser's customer_profiles.json record (so A can store it as-is).
// A flat form object (CSV-style keys) is also accepted and converted.
import { assumptionDefaults } from './data.js';

const num = (v, d = 0) => (v === '' || v == null || Number.isNaN(Number(v)) ? d : Number(v));
const bool = v => v === true || v === 'true' || v === 'True' || v === 1;
const arr = v => (Array.isArray(v) ? v : typeof v === 'string' && v.length ? v.split(';') : []);
const LOANS = ['home', 'car', 'personal', 'education'];

/** Convert a flat form/CSV-style object to the canonical nested profile. Nested input passes through. */
export function fromFlat(f) {
  if (f.dependents || f.liabilities || f.existing_life_cover) return f;
  const children = arr(f.children_ages).map(a => ({ age: num(a) }));
  const parents = arr(f.dependent_parent_ages).map(a => ({ age: num(a) }));
  const hasSpouse = f.spouse_age != null && f.spouse_age !== '';
  const liabilities = LOANS.filter(t => num(f[`${t}_loan_outstanding_inr`]) > 0).map(t => ({
    loan_type: t,
    outstanding_principal_inr: num(f[`${t}_loan_outstanding_inr`]),
    remaining_tenure_months: num(f[`${t}_loan_remaining_months`]),
    interest_rate_pct: num(f[`${t}_loan_interest_rate_pct`]),
    emi_inr: num(f[`${t}_loan_emi_inr`]),
  }));
  const cond = arr(f.health_conditions).filter(c => c && c !== 'none');
  return {
    ...f,
    dependents: {
      spouse: hasSpouse ? { age: num(f.spouse_age), working: bool(f.spouse_working), annual_income_inr: num(f.spouse_annual_income_inr) } : null,
      children, parents,
    },
    liabilities,
    existing_life_cover: { employer_group_inr: num(f.employer_group_life_cover_inr), individual_inr: num(f.individual_life_cover_inr) },
    savings_and_investments: { liquid_savings_inr: num(f.liquid_savings_inr), market_investments_inr: num(f.market_investments_inr), retirement_savings_inr: num(f.retirement_savings_inr) },
    goals: f.goals ?? [],
    health: { smoker_status: f.smoker_status, bmi: f.bmi ?? null, conditions: cond },
    preferences: { risk_appetite: f.risk_appetite, monthly_premium_budget_inr: num(f.monthly_premium_budget_inr), preferred_policy_term_years: f.preferred_policy_term_years === '' ? null : f.preferred_policy_term_years ?? null, preferred_language: f.preferred_language },
  };
}

const GOAL_WORDS = [
  [/educat|school|college|universit|tuition/i, 'child_education', 'child_1'],
  [/marri|wedding/i, 'child_marriage', 'child_1'],
  [/house|home|flat|apartment|property/i, 'house_purchase', 'family'],
  [/retire|pension/i, 'retirement', 'self'],
  [/parent|elder/i, 'parents_care', 'parents'],
];
export const isWebForm = f => f && (f.annualIncome !== undefined || f.dependantsCount !== undefined || f.monthlyExpenses !== undefined);

/**
 * The web questionnaire (camelCase, simplified) -> canonical profile.
 * Nothing is invented: unknown facts stay unknown and the engine treats them with its documented defaults:
 *  - dependantsCount is kept as a bare count (ages unknown) -> support period = insured's working years
 *  - outstandingLoans -> one loan of type "other"; usableSavings -> liquid savings; existingLifeCover -> individual cover
 *  - goal type is read from the goal's NAME ("college" -> education, "wedding" -> marriage ...), otherwise "other"
 *  - customers at/after retirement age are treated as retired (income = pension)
 */
export function fromWebForm(f, opts = {}) {
  const asOfDate = opts.asOfDate ?? f.profile_date ?? new Date().toISOString().slice(0, 10);
  const year = Number(String(asOfDate).slice(0, 4));
  const age = num(f.age);
  const loans = num(f.outstandingLoans);
  const smoker = f.smoker === true || f.smoker === 'true' || f.smoker === 'smoker' || f.smoker_status === 'smoker';
  return {
    profile_id: f.profile_id ?? null, full_name: f.full_name ?? null, age,
    gender: String(f.gender ?? '').toLowerCase(), residency_status: 'resident',
    employment_type: age >= assumptionDefaults.retirement_age ? 'retired' : 'salaried_private',
    annual_income_inr: num(f.annualIncome), expected_income_growth_pct: null,
    monthly_household_expenses_inr: num(f.monthlyExpenses),
    dependents: { spouse: null, children: [], parents: [], count_only: Math.max(0, Math.round(num(f.dependantsCount))) },
    liabilities: loans > 0 ? [{ loan_type: 'other', outstanding_principal_inr: loans, remaining_tenure_months: 0, interest_rate_pct: 0, emi_inr: 0 }] : [],
    existing_life_cover: { employer_group_inr: 0, individual_inr: num(f.existingLifeCover) },
    savings_and_investments: { liquid_savings_inr: num(f.usableSavings), market_investments_inr: 0, retirement_savings_inr: 0 },
    goals: (f.goals ?? []).map((g, i) => {
      const hit = GOAL_WORDS.find(([re]) => re.test(g.goalName ?? ''));
      return { goal_id: `WEB-${i + 1}`, goal_name: g.goalName ?? '', goal_type: hit ? hit[1] : 'other', beneficiary: hit ? hit[2] : 'family',
        target_amount_today_inr: num(g.targetAmount), target_year: year + Math.round(num(g.targetYears)), priority: 'medium' };
    }),
    health: { smoker_status: smoker ? 'smoker' : 'non_smoker', bmi: null, conditions: [] },
    preferences: { risk_appetite: 'medium', monthly_premium_budget_inr: num(f.affordableMonthlyPremium),
      preferred_policy_term_years: f.desiredTenure ? num(f.desiredTenure) : null, preferred_language: null },
    profile_date: asOfDate,
  };
}

/** Canonical profile + a `derived` block that every engine module reads. */
export function normalizeProfile(raw, opts = {}) {
  const f = isWebForm(raw) ? fromWebForm(raw, opts) : fromFlat(raw);
  const smoker = f.health?.smoker_status ?? f.smoker_status ?? 'non_smoker';
  const asOfDate = opts.asOfDate ?? f.profile_date ?? new Date().toISOString().slice(0, 10);
  const spouse = f.dependents?.spouse ?? null;
  const children = (f.dependents?.children ?? []).map(c => num(c.age));
  const parents = (f.dependents?.parents ?? []).map(p => num(p.age));
  const liabilities = (f.liabilities ?? []).map(l => ({
    loan_type: l.loan_type, outstanding: num(l.outstanding_principal_inr), months: num(l.remaining_tenure_months),
    rate: num(l.interest_rate_pct), emi: num(l.emi_inr),
  }));
  const exist = f.existing_life_cover ?? {};
  const sav = f.savings_and_investments ?? {};
  const prefs = f.preferences ?? {};
  const p = {
    profile_id: f.profile_id ?? null,
    full_name: f.full_name ?? null,
    age: num(f.age), gender: f.gender, residency_status: f.residency_status ?? 'resident',
    marital_status: f.marital_status ?? null, employment_type: f.employment_type ?? 'salaried_private',
    annual_income_inr: num(f.annual_income_inr),
    expected_income_growth_pct: f.expected_income_growth_pct == null || f.expected_income_growth_pct === '' ? null : num(f.expected_income_growth_pct),
    monthly_household_expenses_inr: num(f.monthly_household_expenses_inr),
    dependents: { spouse: spouse ? { age: num(spouse.age), working: bool(spouse.working), annual_income_inr: num(spouse.annual_income_inr) } : null,
      children: children.map(age => ({ age })), parents: parents.map(age => ({ age })), count_only: num(f.dependents?.count_only) },
    liabilities: (f.liabilities ?? []),
    existing_life_cover: { employer_group_inr: num(exist.employer_group_inr), individual_inr: num(exist.individual_inr) },
    savings_and_investments: { liquid_savings_inr: num(sav.liquid_savings_inr), market_investments_inr: num(sav.market_investments_inr), retirement_savings_inr: num(sav.retirement_savings_inr) },
    goals: (f.goals ?? []).map(g => ({ ...g, target_amount_today_inr: num(g.target_amount_today_inr), target_year: num(g.target_year) })),
    health: { smoker_status: smoker, bmi: f.health?.bmi ?? null, conditions: f.health?.conditions ?? [] },
    preferences: { risk_appetite: prefs.risk_appetite ?? 'medium', monthly_premium_budget_inr: num(prefs.monthly_premium_budget_inr),
      preferred_policy_term_years: prefs.preferred_policy_term_years ? num(prefs.preferred_policy_term_years) : null, preferred_language: prefs.preferred_language ?? null },
    profile_date: asOfDate,
  };
  p.derived = {
    asOfYear: Number(String(asOfDate).slice(0, 4)),
    smoker, childAges: children, parentAges: parents, spouse: p.dependents.spouse,
    countOnlyDependants: num(f.dependents?.count_only),
    hasDependants: !!(spouse || children.length || parents.length || num(f.dependents?.count_only) > 0),
    loans: liabilities,
    totalLiabilities: liabilities.reduce((s, l) => s + l.outstanding, 0),
    totalEmi: liabilities.reduce((s, l) => s + l.emi, 0),
    existingIndividual: p.existing_life_cover.individual_inr,
    existingEmployer: p.existing_life_cover.employer_group_inr,
  };
  return p;
}

/** Merge optional overrides on top of the organiser's optional default assumptions. */
export const resolveAssumptions = (overrides = {}) => ({ ...assumptionDefaults, ...overrides });

/** Stage-1 input validation. Returns {valid, errors[], warnings[]}. */
export function validateProfile(raw, opts = {}) {
  const errors = [], warnings = [];
  const err = (field, code, message) => errors.push({ field, code, message });
  const warn = (field, code, message) => warnings.push({ field, code, message });
  let p;
  try { p = normalizeProfile(raw, opts); } catch { return { valid: false, errors: [{ field: '*', code: 'malformed', message: 'Profile could not be read.' }], warnings }; }
  const isNum = v => v !== '' && v != null && Number.isFinite(Number(v));
  const f = isWebForm(raw) ? fromWebForm(raw, opts) : fromFlat(raw ?? {});
  if (!isNum(f.age) || !Number.isInteger(Number(f.age))) err('age', 'required', 'Age must be a whole number.');
  else if (p.age < 18) err('age', 'min_age', 'You must be at least 18 years old.');
  else if (p.age > 99) err('age', 'max_age', 'Age must be 99 or below.');
  if (!['male', 'female'].includes(p.gender)) err('gender', 'required', 'Select male or female (needed for official premium rates).');
  if (!['smoker', 'non_smoker'].includes(p.derived.smoker)) err('smoker_status', 'required', 'Select smoker or non-smoker.');
  if (!isNum(f.annual_income_inr) || p.annual_income_inr < 0) err('annual_income_inr', 'invalid', 'Annual income must be 0 or more.');
  if (!isNum(f.monthly_household_expenses_inr) || p.monthly_household_expenses_inr < 0) err('monthly_household_expenses_inr', 'invalid', 'Monthly expenses must be 0 or more.');
  const d = p.dependents;
  if (d.spouse && (d.spouse.age < 18 || d.spouse.age > 100)) err('spouse_age', 'invalid', 'Spouse age must be between 18 and 100.');
  d.children.forEach((c, i) => { if (c.age < 0 || c.age > 60) err(`children[${i}]`, 'invalid', 'Child age must be between 0 and 60.'); });
  d.parents.forEach((c, i) => { if (c.age < 30 || c.age > 110) err(`parents[${i}]`, 'invalid', 'Parent age looks wrong.'); });
  (f.liabilities ?? []).forEach((l, i) => {
    if (num(l.outstanding_principal_inr) < 0) err(`liabilities[${i}]`, 'invalid', 'Loan outstanding cannot be negative.');
    if (num(l.emi_inr) < 0) err(`liabilities[${i}]`, 'invalid', 'EMI cannot be negative.');
  });
  const ex = p.existing_life_cover;
  if (ex.individual_inr < 0 || ex.employer_group_inr < 0) err('existing_life_cover', 'invalid', 'Existing cover cannot be negative.');
  for (const [k, v] of Object.entries(p.savings_and_investments)) if (v < 0) err(k, 'invalid', 'Savings cannot be negative.');
  p.goals.forEach((g, i) => {
    if (!(g.target_amount_today_inr > 0)) err(`goals[${i}]`, 'invalid', 'Goal amount must be above 0.');
    if (!Number.isInteger(g.target_year) || g.target_year < p.derived.asOfYear || g.target_year > p.derived.asOfYear + 70) err(`goals[${i}]`, 'invalid', `Goal year must be between ${p.derived.asOfYear} and ${p.derived.asOfYear + 70}.`);
  });
  if (p.preferences.monthly_premium_budget_inr < 0) err('monthly_premium_budget_inr', 'invalid', 'Budget cannot be negative.');
  const t = p.preferences.preferred_policy_term_years;
  if (t != null && (t < 5 || t > 70)) err('preferred_policy_term_years', 'invalid', 'Preferred term must be between 5 and 70 years (or left blank).');
  if (p.age && t != null && p.age + t > 100) err('preferred_policy_term_years', 'invalid', 'Age + term cannot pass 100.');
  // Soft warnings (do not block the journey)
  const annualOut = p.monthly_household_expenses_inr * 12 + p.derived.totalEmi * 12;
  const householdIncome = p.annual_income_inr + (d.spouse?.annual_income_inr ?? 0);
  if (errors.length === 0 && annualOut > householdIncome && householdIncome > 0) warn('monthly_household_expenses_inr', 'expenses_exceed_income', 'Expenses and EMIs exceed household income - please double-check the figures.');
  if (errors.length === 0 && p.annual_income_inr === 0 && p.employment_type !== 'homemaker') warn('annual_income_inr', 'no_income', 'No income entered: income-based (HLV) cover will be zero and some products need an earning applicant.');
  if (errors.length === 0 && p.preferences.monthly_premium_budget_inr === 0) warn('monthly_premium_budget_inr', 'zero_budget', 'A premium budget of 0 means no product can be recommended within budget.');
  return { valid: errors.length === 0, errors, warnings };
}
