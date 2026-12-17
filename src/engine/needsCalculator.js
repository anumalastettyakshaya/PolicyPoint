// Needs Approach: what the family would need if the insured died today, minus resources they already have.
//
//  Gross needs = liabilities + family living expenses (PV) + goals (PV) + emergency fund + final expenses
//  Net needs   = Gross needs - usable assets            (floored at 0)
//
// Existing life cover is NOT subtracted here (that happens once, in protectionGap.js) - avoids double counting.
// Retirement goals ("self"/"self_and_spouse") are excluded by default: they fund the insured's own retirement,
// not a dependant's need. Switch on with opts.includeRetirementGoals.
import { resolveAssumptions } from './profile.js';
import { futureValue, presentValue } from './utils.js';

/** Years the household is expected to rely on the insured's income. Longest of the dependant horizons. */
export function supportYears(profile, A) {
  const d = profile.derived, retired = profile.employment_type === 'retired';
  const parts = [];
  parts.push({ who: 'insured working years', years: retired ? 0 : Math.max(0, A.retirement_age - profile.age) });
  if (d.childAges.length) parts.push({ who: 'youngest child', years: Math.max(0, A.child_dependency_end_age - Math.min(...d.childAges)) });
  if (d.spouse && !d.spouse.working) parts.push({ who: 'non-working spouse', years: Math.max(0, A.life_expectancy_age - d.spouse.age) });
  if (d.countOnlyDependants > 0) parts.push({ who: 'dependants (ages not provided: insured working years used)', years: retired ? Math.max(0, A.life_expectancy_age - profile.age) : Math.max(0, A.retirement_age - profile.age) });
  if (d.parentAges.length) parts.push({ who: 'dependent parents', years: Math.max(...d.parentAges.map(a => Math.max(0, A.life_expectancy_age - a))) });
  const best = parts.reduce((b, x) => (x.years > b.years ? x : b), { who: 'none', years: 0 });
  return { years: d.hasDependants ? best.years : 0, driver: d.hasDependants ? best.who : 'no dependants', parts };
}

export function calculateNeeds(profile, overrides = {}, opts = {}) {
  const A = resolveAssumptions(overrides);
  const d = profile.derived;
  const disc = A.post_tax_return_on_payout_pct_pa;
  const infl = A.general_inflation_pct_pa;
  const comps = [];
  const add = (key, label, amount, detail) => comps.push({ key, label, amount: Math.round(amount), detail });

  // 1. Liabilities
  add('liabilities', 'Outstanding loans', d.totalLiabilities, d.loans.length ? d.loans.map(l => `${l.loan_type} loan`).join(', ') : 'No loans');

  // 2. Family living expenses after the insured is gone
  const sup = supportYears(profile, A);
  const annualExpense = profile.monthly_household_expenses_inr * 12 * (1 - A.household_expense_share_of_deceased_pct / 100);
  const spouseOffset = d.spouse?.working ? d.spouse.annual_income_inr : 0;
  const netAnnual = Math.max(0, annualExpense - spouseOffset);
  let expPv = 0;
  for (let k = 1; k <= sup.years; k++) expPv += (netAnnual * Math.pow(1 + infl / 100, k - 1)) / Math.pow(1 + disc / 100, k);
  add('living_expenses', 'Family living expenses', expPv,
    d.hasDependants ? `${sup.years} yrs (${sup.driver}); ${Math.round(netAnnual).toLocaleString('en-IN')}/yr after removing ${A.household_expense_share_of_deceased_pct}% of the insured's own spending` + (spouseOffset ? ' and spouse income' : '') : 'No dependants');

  // 3. Goals
  const goals = profile.goals.map(g => {
    const isRetire = g.goal_type === 'retirement';
    const years = Math.max(0, g.target_year - d.asOfYear);
    const rate = g.goal_type === 'child_education' ? A.education_inflation_pct_pa : infl;
    const fv = futureValue(g.target_amount_today_inr, rate, years);
    const pv = presentValue(fv, disc, years);
    const counted = !(isRetire && !opts.includeRetirementGoals);
    return { goal_id: g.goal_id, goal_type: g.goal_type, beneficiary: g.beneficiary, priority: g.priority, target_year: g.target_year,
      today_amount: g.target_amount_today_inr, future_cost: Math.round(fv), present_value: Math.round(pv), counted,
      reason_excluded: counted ? null : "Retirement goal funds the insured's own retirement, not the family's protection need." };
  });
  const goalsPv = goals.filter(g => g.counted).reduce((s, g) => s + g.present_value, 0);
  add('goals', 'Future goals', goalsPv, `${goals.filter(g => g.counted).length} of ${goals.length} goals counted`);

  // 4. Emergency buffer + 5. final expenses
  add('emergency_fund', 'Emergency fund', d.hasDependants ? profile.monthly_household_expenses_inr * A.emergency_fund_months : 0,
    d.hasDependants ? `${A.emergency_fund_months} months of household expenses` : 'No dependants');
  add('final_expenses', 'Final expenses', A.final_expenses_inr, 'Funeral, legal and administrative costs');

  const gross = comps.reduce((s, c) => s + c.amount, 0);

  // Resources the family can use
  const sav = profile.savings_and_investments;
  const retirementCounted = A.count_retirement_savings_as_available_assets ? sav.retirement_savings_inr : 0;
  const assets = { liquid_savings: sav.liquid_savings_inr, market_investments: sav.market_investments_inr,
    retirement_savings_counted: retirementCounted, retirement_savings_excluded: A.count_retirement_savings_as_available_assets ? 0 : sav.retirement_savings_inr };
  const assetsTotal = assets.liquid_savings + assets.market_investments + assets.retirement_savings_counted;
  const net = Math.max(0, gross - assetsTotal);
  return {
    method: 'NEEDS', gross_needs: gross, usable_assets: assetsTotal, assets, net_needs: net,
    components: comps, goals, support_years: sup.years, support_driver: sup.driver,
    assumptions: { general_inflation_pct: infl, education_inflation_pct: A.education_inflation_pct_pa, discount_rate_pct: disc,
      expense_reduction_pct: A.household_expense_share_of_deceased_pct, emergency_fund_months: A.emergency_fund_months,
      count_retirement_savings: A.count_retirement_savings_as_available_assets, include_retirement_goals: !!opts.includeRetirementGoals },
    explanation: [
      'Needs = loans + family expenses + goals + emergency fund + final expenses, less liquid savings and market investments.',
      A.count_retirement_savings_as_available_assets ? 'Retirement savings (EPF/PPF/NPS) counted as available.' : 'Retirement savings (EPF/PPF/NPS) are not counted as available to the family.',
      'Existing life insurance is deducted later, in the protection-gap step, so it is never counted twice.',
    ],
  };
}
