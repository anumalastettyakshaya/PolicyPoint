// ULIP pricing + fund projection (README 6.2). ULIPs have no rate table: the customer chooses the premium.
// Fund growth uses ONE documented simplification (monthly steps); results are illustrations, not guarantees.
import { getProduct, ulipFunds, mortalityRate, getRider } from './data.js';
import { INSTALMENTS_PER_YEAR, priceRiders, unavailable } from './premiumEstimator.js';
import { roundHalfUp, round2, sum } from './utils.js';
import { assumptionDefaults } from './data.js';

export const saMultiples = (product, age) =>
  age <= 44 ? product.sa_multiple_of_annual_premium.entry_age_upto_44 : product.sa_multiple_of_annual_premium.entry_age_45_plus;

/** Parse rules like "limited_10 needs policy term >= 15". */
export function paymentRuleOk(product, option, term) {
  const rules = product.premium_payment_rules ?? '';
  for (const part of rules.split(';')) {
    const m = part.trim().match(/^(\w+) needs policy term >= (\d+)$/);
    if (m && m[1] === option && term < Number(m[2])) return false;
  }
  return true;
}
export function ulipTerms(product, age) {
  const [a, b] = product.allowed_policy_terms.includes('-') ? product.allowed_policy_terms.split('-').map(Number) : [null, null];
  const all = a != null ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : product.allowed_policy_terms.split(';').map(Number);
  return all.filter(t => age + t <= product.max_maturity_age);
}
export function defaultFundId(productId, riskAppetite = 'medium') {
  const want = { high: 'high', medium: 'moderate', low: 'low_to_moderate' }[riskAppetite] ?? 'moderate';
  const avail = ulipFunds.filter(f => f.available_on_product_ids.includes(productId));
  return (avail.find(f => f.risk_level === want) ?? avail[0])?.fund_id ?? null;
}
const bandPick = (list, year) => list.find(b => year >= b.from_year && (b.to_year == null || year <= b.to_year));

/** Month-by-month fund projection at a gross return scenario (e.g. 4 or 8). */
export function projectUlip({ product, age, gender, smoker, annualPremium, sumAssured, termYears, payOption, mode, fundId, grossReturnPct }) {
  const fund = ulipFunds.find(f => f.fund_id === fundId);
  const net = (grossReturnPct - fund.fmc_pct_pa) / 100;
  const monthlyGrowth = Math.pow(1 + net, 1 / 12) - 1;
  const ppt = payOption === 'single' ? 1 : payOption === 'regular' ? termYears : Number(payOption.split('_')[1]);
  const every = payOption === 'single' ? null : 12 / INSTALMENTS_PER_YEAR[mode];
  const instalment = payOption === 'single' ? annualPremium : annualPremium / INSTALMENTS_PER_YEAR[mode];
  let value = 0, paid = 0, allocCharges = 0, adminCharges = 0, mortCharges = 0; const series = [];
  for (let m = 1; m <= termYears * 12; m++) {
    const year = Math.floor((m - 1) / 12) + 1;
    const due = payOption === 'single' ? m === 1 : year <= ppt && (m - 1) % every === 0;
    if (due) {
      paid += instalment;
      const alloc = bandPick(product.ulip_charges.premium_allocation_charge_pct, year)?.pct ?? 0;
      value += instalment * (1 - alloc / 100);
      allocCharges += instalment * (alloc / 100);
    }
    const admin = bandPick(product.ulip_charges.policy_admin_charge_inr_per_month, year)?.inr ?? 0;
    value -= admin; adminCharges += admin;
    const attained = age + year - 1;
    const death = Math.max(sumAssured, value, 1.05 * paid);
    const sar = Math.max(death - value, 0);
    const mort = ((mortalityRate(attained, gender, smoker) ?? 0) / 12) * (sar / 1000);
    value -= mort; mortCharges += mort;
    value = Math.max(0, value) * (1 + monthlyGrowth);
    if (m % 12 === 0) series.push({ year: m / 12, premiums_paid: Math.round(paid), fund_value: Math.round(value), death_benefit: Math.round(Math.max(sumAssured, value, 1.05 * paid)) });
  }
  return { gross_return_pct: grossReturnPct, fund_management_charge_pct: fund.fmc_pct_pa, maturity_value: Math.round(value), total_premiums_paid: Math.round(paid),
    charges: { premium_allocation: Math.round(allocCharges), policy_admin: Math.round(adminCharges), mortality: Math.round(mortCharges) }, series };
}

export function quoteUlip({ productId, age, gender, smoker, annualPremium, saMultiple, termYears, paymentOption, mode = 'monthly', fundId, riskAppetite, riders = [], withProjection = true }) {
  const product = getProduct(productId);
  if (!product || product.product_type !== 'ULIP') return unavailable('unknown_product', 'Not a ULIP product.');
  if (age < product.min_entry_age || age > product.max_entry_age) return unavailable('age_out_of_range', `Entry age must be ${product.min_entry_age}-${product.max_entry_age}.`);
  if (!product.premium_payment_options.split(';').includes(paymentOption)) return unavailable('payment_option_not_offered', `${paymentOption} is not offered.`);
  if (!ulipTerms(product, age).includes(termYears)) return unavailable('term_not_allowed', 'Policy term not allowed for this age.', { allowed_terms: ulipTerms(product, age) });
  if (!paymentRuleOk(product, paymentOption, termYears)) return unavailable('payment_rule', product.premium_payment_rules);
  if (annualPremium < product.min_annual_premium_inr || annualPremium > product.max_annual_premium_inr) return unavailable('premium_out_of_range', `Annualised premium must be between ${product.min_annual_premium_inr} and ${product.max_annual_premium_inr}.`);
  const multiples = saMultiple ?? Math.max(...saMultiples(product, age));
  if (!saMultiples(product, age).includes(multiples)) return unavailable('multiple_not_allowed', `Allowed sum-assured multiples at age ${age}: ${saMultiples(product, age).join(', ')}.`);
  const single = paymentOption === 'single';
  if (!single && !product.premium_modes.split(';').includes(mode)) return unavailable('mode_not_offered', `${mode} mode is not offered.`);
  const sa = Math.round(annualPremium * multiples);
  const n = single ? 0 : INSTALMENTS_PER_YEAR[mode];
  const baseInstalment = roundHalfUp(single ? annualPremium : annualPremium / n);
  const ppt = single ? 1 : paymentOption === 'regular' ? termYears : Number(paymentOption.split('_')[1]);
  const { riders: rp, rejected } = priceRiders({ product, riderRequests: riders, age, smoker, baseSa: sa, baseAnnualPremium: annualPremium, payOption: paymentOption, ppt });
  const riderOut = rp.map(r => ({ ...r, instalment: roundHalfUp(r.annual_premium / (n || 1)) }));
  const fid = fundId ?? defaultFundId(productId, riskAppetite);
  const out = {
    available: true, product_id: productId, product_name: product.product_name, product_type: 'ULIP', variant: product.variant,
    inputs: { age, gender, smoker_status: smoker, annualised_premium: annualPremium, sa_multiple: multiples, policy_term_years: termYears, payment_option: paymentOption, mode: single ? 'single' : mode, fund_id: fid },
    sum_assured: sa, policy_term_years: termYears, payment_option: paymentOption, mode: single ? 'single' : mode, premium_paying_term_years: ppt, base_instalment: baseInstalment, base_annual_premium: round2(annualPremium),
    riders: riderOut, rejected_riders: rejected, total_instalment: baseInstalment + sum(riderOut.map(r => r.instalment)),
    instalments_per_year: n, monthly_equivalent: single ? null : round2((baseInstalment * n + sum(riderOut.map(r => r.instalment * n))) / 12),
    annual_outflow: single ? 0 : baseInstalment * n + sum(riderOut.map(r => r.instalment * n)), single_premium: single ? annualPremium : null,
    lock_in_years: product.lock_in_years,
    pricing_source: 'ulip_premium_chosen_by_customer',
    notes: ['ULIP returns are market-linked and NOT guaranteed.', `${product.lock_in_years}-year lock-in applies.`],
  };
  if (withProjection) {
    const scenarios = assumptionDefaults.benefit_illustration_gross_returns_pct;
    out.projections = scenarios.map(r => projectUlip({ product, age, gender, smoker, annualPremium, sumAssured: sa, termYears, payOption: paymentOption, mode, fundId: fid, grossReturnPct: r }));
    out.notes.push(`Projections use illustrative gross returns of ${scenarios.join('% and ')}% a year, not forecasts.`);
  }
  return out;
}
