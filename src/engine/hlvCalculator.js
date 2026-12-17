// Human Life Value (income-based). Pure function, independently testable.
//
// HLV = present value of the income the family would lose if the insured died today, after removing
//       the share the insured spends on themselves.
//   Year k (k = 1..N):  contribution_k = income * (1+g)^(k-1) * (1 - selfShare)
//   HLV = sum_k contribution_k / (1+r)^k           (end-of-year cash flows)
//   N = retirement_age - age   (working customers);  life_expectancy_age - age (retired, pension, g = 0)
//   Homemaker with no income: homemaker_services_value_annual_inr, grown at general inflation, no self-share deduction.
import { resolveAssumptions } from './profile.js';
import { round2 } from './utils.js';

export function calculateHLV(profile, overrides = {}) {
  const A = resolveAssumptions(overrides);
  const age = profile.age;
  const retired = profile.employment_type === 'retired';
  const homemaker = profile.annual_income_inr === 0 && profile.employment_type === 'homemaker';
  const r = A.post_tax_return_on_payout_pct_pa / 100;
  const selfShare = A.self_consumption_share_of_income_pct / 100;

  let years, baseIncome, g, basis, deductSelf = true;
  if (homemaker) {
    years = Math.max(0, A.retirement_age - age); baseIncome = A.homemaker_services_value_annual_inr;
    g = A.general_inflation_pct_pa / 100; deductSelf = false;
    basis = 'Homemaker: income replaced by the yearly value of household services; grown at general inflation.';
  } else if (retired) {
    years = Math.max(0, A.life_expectancy_age - age); baseIncome = profile.annual_income_inr; g = 0;
    basis = 'Retired: pension treated as income until life expectancy, with no growth assumed.';
  } else {
    years = Math.max(0, A.retirement_age - age); baseIncome = profile.annual_income_inr;
    const own = profile.expected_income_growth_pct;
    g = (own ?? A.default_income_growth_pct_pa) / 100;
    basis = own != null ? "Income grown at the customer's own expected growth rate." : 'Income grown at the default income-growth assumption.';
  }
  const share = deductSelf ? selfShare : 0;
  let pv = 0; const schedule = [];
  for (let k = 1; k <= years; k++) {
    const contribution = baseIncome * Math.pow(1 + g, k - 1) * (1 - share);
    const discounted = contribution / Math.pow(1 + r, k);
    pv += discounted;
    schedule.push({ year: k, age: age + k, contribution: Math.round(contribution), present_value: Math.round(discounted) });
  }
  const hlv = Math.round(pv);
  return {
    method: 'HLV',
    human_life_value: hlv,
    inputs: { age, annual_income: baseIncome, income_growth_pct: round2(g * 100), working_years: years },
    assumptions: {
      retirement_age: A.retirement_age, discount_rate_pct: A.post_tax_return_on_payout_pct_pa,
      self_consumption_share_pct: deductSelf ? A.self_consumption_share_of_income_pct : 0,
      life_expectancy_age: A.life_expectancy_age,
    },
    first_year_contribution: schedule[0]?.contribution ?? 0,
    schedule,
    explanation: [
      basis,
      `Counted ${years} year(s) of income (age ${age} to ${age + years}).`,
      `Each year's contribution = income x growth x (1 - ${share * 100}% personal spending), discounted at ${A.post_tax_return_on_payout_pct_pa}% a year.`,
      years === 0 ? 'No remaining earning years, so HLV is 0.' : `Present value of all contributions = ${Math.round(pv).toLocaleString('en-IN')}.`,
    ],
  };
}
