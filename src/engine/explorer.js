// Backend for Stage 3 sliders: what values are allowed, and what a chosen combination costs.
import { getProduct, availablePaymentOptions, availableTerms, isUlip, riders, ulipFunds } from './data.js';
import { quoteNonLinked, unavailable, MODES, riderAgeBand, decreasingCoverSchedule } from './premiumEstimator.js';
import { quoteUlip, ulipTerms, saMultiples, paymentRuleOk } from './ulipEstimator.js';
import { coverCapacity, basicEligibility } from './eligibility.js';

/** Allowed ranges so the UI can configure sliders from official data (no hardcoded limits in the frontend). */
export function sliderConfig(productId, profile) {
  const p = getProduct(productId);
  if (!p) return null;
  const smoker = profile.derived.smoker;
  const cap = coverCapacity(profile, p);
  const modes = p.premium_modes.split(';').filter(m => MODES.includes(m));
  const riderOpts = riders.filter(r => (p.riders_allowed ?? []).includes(r.rider_id) && profile.age >= r.min_entry_age && profile.age <= r.max_entry_age && (r.rate_basis === 'included_free' || r[riderAgeBand(profile.age)] != null))
    .map(r => ({ rider_id: r.rider_id, name: r.rider_name, category: r.rider_category, rate_basis: r.rate_basis, min_sum_assured: r.min_rider_sa_inr, max_sum_assured: r.max_rider_sa_inr, max_pct_of_base_sa: r.max_rider_sa_pct_of_base_sa, benefit: r.benefit }));
  const base = { product_id: productId, product_type: p.product_type, eligibility_issues: basicEligibility(profile, p), max_new_cover_by_underwriting_rules: Math.round(cap.max_new_cover), cover_rule: cap.rule, modes, riders: riderOpts };
  if (isUlip(p)) {
    return { ...base, payment_options: p.premium_payment_options.split(';'), policy_terms: ulipTerms(p, profile.age),
      annual_premium: { min: p.min_annual_premium_inr, max: p.max_annual_premium_inr, step: 1000 }, sa_multiples: saMultiples(p, profile.age),
      funds: ulipFunds.filter(f => f.available_on_product_ids.includes(productId)).map(f => ({ fund_id: f.fund_id, name: f.fund_name, risk_level: f.risk_level, fmc_pct_pa: f.fmc_pct_pa })) };
  }
  const options = availablePaymentOptions(productId);
  const termsByOption = Object.fromEntries(options.map(o => [o, availableTerms(productId, o, profile.age, profile.gender, smoker)]).filter(([, t]) => t.length));
  return { ...base, payment_options: Object.keys(termsByOption), terms_by_payment_option: termsByOption,
    sum_assured: { min: p.min_sum_assured_inr, max: Math.min(p.max_sum_assured_inr, Math.max(0, Math.floor(cap.max_new_cover / p.sum_assured_step_inr) * p.sum_assured_step_inr)), step: p.sum_assured_step_inr, product_max: p.max_sum_assured_inr } };
}

/**
 * Re-price a chosen combination from the official data.
 * selection: {sum_assured, policy_term_years, payment_option, mode, riders:[{rider_id,sum_assured}], annual_premium, sa_multiple, fund_id}
 */
/** Official-data pricing only (no underwriting caps). who = {age, gender, smoker, riskAppetite?}. */
export function priceSelection(productId, who, s) {
  const p = getProduct(productId);
  if (!p) return unavailable('unknown_product', 'Unknown product.');
  let q;
  if (isUlip(p)) {
    q = quoteUlip({ productId, age: who.age, gender: who.gender, smoker: who.smoker, annualPremium: s.annual_premium, saMultiple: s.sa_multiple, termYears: s.policy_term_years, paymentOption: s.payment_option, mode: s.mode ?? 'monthly', fundId: s.fund_id, riskAppetite: who.riskAppetite, riders: s.riders ?? [] });
  } else {
    q = quoteNonLinked({ productId, age: who.age, gender: who.gender, smoker: who.smoker, sumAssured: s.sum_assured, termYears: s.policy_term_years, paymentOption: s.payment_option, mode: s.mode ?? 'monthly', riders: s.riders ?? [] });
    if (q.available && p.variant === 'decreasing_cover_term') q.cover_schedule = decreasingCoverSchedule(s.sum_assured, s.policy_term_years, p.extra_rules?.cover_schedule_interest_rate_pct);
  }
  return q;
}

export function explore(productId, profile, selection) {
  const p = getProduct(productId);
  if (!p) return unavailable('unknown_product', 'Unknown product.');
  const bad = basicEligibility(profile, p);
  if (bad.length) return unavailable('not_eligible', bad.join(' '), { reasons: bad });
  const s = selection;
  const cap = coverCapacity(profile, p);
  const sa = isUlip(p) ? Math.round(s.annual_premium * (s.sa_multiple ?? Math.max(...saMultiples(p, profile.age)))) : s.sum_assured;
  if (sa > cap.max_new_cover) return unavailable('cover_cap_exceeded', `Cover would exceed your underwriting limit of ${Math.round(cap.max_new_cover)}.`, { limit: Math.round(cap.max_new_cover) });
  const q = priceSelection(productId, { age: profile.age, gender: profile.gender, smoker: profile.derived.smoker, riskAppetite: profile.preferences.risk_appetite }, s);
  if (q.available) {
    const budget = profile.preferences.monthly_premium_budget_inr;
    q.budget = { monthly_budget: budget, monthly_premium: q.monthly_equivalent, within_budget: q.monthly_equivalent == null ? null : q.monthly_equivalent <= budget };
  }
  return q;
}
