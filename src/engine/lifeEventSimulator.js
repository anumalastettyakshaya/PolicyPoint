// What-if engine for life events. Re-runs the SAME calculators on a modified copy of the profile.
// Output is a planning estimate only; a life event does not change any existing policy automatically.
import { customers } from './data.js';
import { calculateCover } from './assessment.js';
import { matchProducts } from './productMatcher.js';
import { normalizeProfile } from './profile.js';

const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
// Scenario defaults come from the organiser dataset itself (not invented); every one can be overridden by the UI.
export const SCENARIO_DEFAULTS = {
  child_education_today_inr: median(customers.flatMap(c => c.goals.filter(g => g.goal_type === 'child_education').map(g => g.target_amount_today_inr))),
  home_loan_interest_rate_pct: median(customers.flatMap(c => c.liabilities.filter(l => l.loan_type === 'home').map(l => l.interest_rate_pct))),
  home_loan_months: median(customers.flatMap(c => c.liabilities.filter(l => l.loan_type === 'home').map(l => l.remaining_tenure_months))),
  child_education_years_from_birth: 18, // ASSUMPTION (disclosed in notes): education starts at age 18 for a newborn
  child_education_years_ahead_median: median(customers.flatMap(c => c.goals.filter(g => g.goal_type === 'child_education').map(g => g.target_year - Number(String(c.profile_date).slice(0, 4))))),
};
export const EVENT_TYPES = ['marriage', 'child', 'home_loan', 'income_change', 'dependants_change', 'education_goal'];

const clone = o => JSON.parse(JSON.stringify(o));
const canonical = p => { const c = clone(p); delete c.derived; return c; };
const emi = (principal, ratePct, months) => { const r = ratePct / 1200; return Math.round(r === 0 ? principal / months : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)); };

export function applyEvent(profile, ev) {
  const c = canonical(profile), notes = [];
  const year = profile.derived.asOfYear;
  const addExpenses = ev.added_monthly_expenses_inr ?? 0;
  switch (ev.type) {
    case 'marriage':
      if (c.dependents.spouse) throw new Error('Profile already has a spouse.');
      c.dependents.spouse = { age: ev.spouse_age ?? c.age, working: !!ev.spouse_working, annual_income_inr: ev.spouse_annual_income_inr ?? 0 };
      c.marital_status = 'married'; break;
    case 'child': {
      const age = ev.child_age ?? 0;
      c.dependents.children.push({ age });
      const goalYear = ev.education_year ?? year + Math.max(0, SCENARIO_DEFAULTS.child_education_years_from_birth - age);
      c.goals.push({ goal_id: 'SIM-EDU', goal_type: 'child_education', beneficiary: `child_${c.dependents.children.length}`, target_amount_today_inr: ev.education_goal_today_inr ?? SCENARIO_DEFAULTS.child_education_today_inr, target_year: goalYear, priority: 'high' });
      if (ev.education_goal_today_inr == null) notes.push(`Education cost defaults to the dataset's median child-education goal (${SCENARIO_DEFAULTS.child_education_today_inr}).`);
      notes.push(`Assumes the child's education starts at age ${SCENARIO_DEFAULTS.child_education_years_from_birth}.`); break; }
    case 'education_goal': {
      const yrs = ev.years_ahead ?? SCENARIO_DEFAULTS.child_education_years_ahead_median;
      c.goals.push({ goal_id: 'SIM-EDU', goal_type: 'child_education', beneficiary: 'child_1', target_amount_today_inr: ev.education_goal_today_inr ?? SCENARIO_DEFAULTS.child_education_today_inr, target_year: year + yrs, priority: 'high' });
      if (ev.years_ahead == null) notes.push(`Goal timing defaults to ${yrs} years ahead (median of the organiser dataset's child-education goals).`); break; }
    case 'home_loan': {
      const rate = ev.interest_rate_pct ?? SCENARIO_DEFAULTS.home_loan_interest_rate_pct, months = ev.months ?? SCENARIO_DEFAULTS.home_loan_months;
      c.liabilities.push({ loan_type: 'home', outstanding_principal_inr: ev.amount_inr, remaining_tenure_months: months, interest_rate_pct: rate, emi_inr: ev.emi_inr ?? emi(ev.amount_inr, rate, months) }); break; }
    case 'income_change':
      c.annual_income_inr = ev.new_annual_income_inr ?? Math.round(c.annual_income_inr * (1 + (ev.change_pct ?? 0) / 100)); break;
    case 'dependants_change':
      (ev.add_children ?? []).forEach(age => c.dependents.children.push({ age }));
      (ev.add_parents ?? []).forEach(age => c.dependents.parents.push({ age }));
      if (ev.remove_children) c.dependents.children = c.dependents.children.slice(0, Math.max(0, c.dependents.children.length - ev.remove_children)); break;
    default: throw new Error(`Unknown life event: ${ev.type}`);
  }
  c.monthly_household_expenses_inr += addExpenses;
  if (addExpenses) notes.push(`Household expenses raised by ${addExpenses}/month as entered.`);
  return { profile: normalizeProfile(c), notes };
}

const summary = r => ({ hlv: r.hlv.human_life_value, needs: r.needs.net_needs, required_cover: r.protection_gap.required_cover,
  existing_cover: r.protection_gap.existing_cover_total, additional_cover_required: r.protection_gap.additional_cover_required,
  components: Object.fromEntries(r.needs.components.map(c => [c.key, c.amount])) });

export function simulateLifeEvent(rawProfile, event, opts = {}) {
  const base = calculateCover(rawProfile, opts);
  const { profile: after, notes } = applyEvent(base.profile, event);
  const next = calculateCover(after, opts);
  const before = summary(base), aft = summary(next);
  const delta = Object.fromEntries(['hlv', 'needs', 'required_cover', 'additional_cover_required'].map(k => [k, aft[k] - before[k]]));
  const out = {
    event, before, after: aft, delta, notes,
    chart: { series: [['hlv', 'Human Life Value'], ['needs', 'Needs Approach'], ['required_cover', 'Required cover'], ['additional_cover_required', 'Additional cover required']].map(([k, label]) => ({ key: k, label, before: before[k], after: aft[k] })) },
    disclaimer: 'Estimate based on the assumptions shown. A life event does not automatically change any existing policy; you may need new cover or advice.',
  };
  if (opts.withProducts) out.after_products = matchProducts(next.profile, next, opts);
  return out;
}
