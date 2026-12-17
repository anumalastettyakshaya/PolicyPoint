// Non-linked premium pricing (Term Life, Whole Life, Endowment). Follows README section 6.1 exactly:
//   1) official rate lookup  2) base = rate x (SA/1000) x band factor  3) riders  4) modal instalment (round each part half-up)
// If the exact combination is not in premium_rates, the quote is {available:false} - never an invented rate.
import { getProduct, getRider, lookupRate, rateKey, payingTerm, availableTerms, isUlip } from './data.js';
import { roundHalfUp, round2, sum } from './utils.js';

export const MODES = ['annual', 'half_yearly', 'quarterly', 'monthly'];
export const INSTALMENTS_PER_YEAR = { annual: 1, half_yearly: 2, quarterly: 4, monthly: 12 };

export const unavailable = (code, reason, extra = {}) => ({ available: false, code, reason, ...extra });

export function bandFactor(product, sa) {
  const band = (product.sa_band_factors ?? []).find(b => sa >= b.min_sa_inr && (b.max_sa_inr == null || sa <= b.max_sa_inr));
  return band ? band.factor : null;
}
export function modalFactor(product, mode) {
  const v = product[`modal_factor_${mode}`];
  if (v != null) return v;
  return 1 / INSTALMENTS_PER_YEAR[mode]; // ULIPs: no loading
}
export function riderAgeBand(age) {
  if (age >= 18 && age <= 30) return 'rate_entry_age_18_30';
  if (age <= 40) return 'rate_entry_age_31_40';
  if (age <= 50) return 'rate_entry_age_41_50';
  if (age <= 60) return 'rate_entry_age_51_60';
  if (age <= 65) return 'rate_entry_age_61_65';
  return null;
}

/**
 * Price riders on top of a base premium. riderRequests = [{rider_id, sum_assured?}].
 * Returns {riders:[priced], rejected:[{rider_id, reason}]}. Caps are applied in request order.
 */
export function priceRiders({ product, riderRequests = [], age, smoker, baseSa, baseAnnualPremium, payOption, ppt }) {
  const priced = [], rejected = [], categoryTotals = {};
  for (const req of riderRequests) {
    const r = getRider(req.rider_id);
    const no = reason => rejected.push({ rider_id: req.rider_id, reason });
    if (!r) { no('Unknown rider.'); continue; }
    if (!(product.riders_allowed ?? []).includes(r.rider_id) || !r.available_on_product_ids.includes(product.product_id)) { no('Rider is not available on this product.'); continue; }
    if (payOption === 'single') { no('Riders cannot be added to single-premium plans.'); continue; }
    if (age < r.min_entry_age || age > r.max_entry_age) { no(`Entry age must be ${r.min_entry_age}-${r.max_entry_age}.`); continue; }
    const years = Math.min(ppt, r.max_cover_age - age);
    if (years <= 0) { no(`Rider cover ends at age ${r.max_cover_age}.`); continue; }
    if (r.rate_basis === 'included_free') {
      priced.push({ rider_id: r.rider_id, name: r.rider_name, category: r.rider_category, sum_assured: null, annual_premium: 0, years, pays_until_age: age + years, included_free: true });
      continue;
    }
    const rate = r[riderAgeBand(age)];
    if (rate == null) { no('Rider is not available at this entry age.'); continue; }
    const mult = smoker === 'smoker' ? r.smoker_multiplier : 1;
    let annual, rsa = null;
    if (r.rate_basis === 'per_1000_rider_sa') {
      rsa = req.sum_assured;
      const maxSa = Math.min(r.max_rider_sa_inr, (baseSa * r.max_rider_sa_pct_of_base_sa) / 100);
      if (!(rsa >= r.min_rider_sa_inr)) { no(`Rider sum assured must be at least ${r.min_rider_sa_inr}.`); continue; }
      if (rsa > maxSa) { no(`Rider sum assured cannot exceed ${Math.round(maxSa)} (rider limit / ${r.max_rider_sa_pct_of_base_sa}% of base cover).`); continue; }
      annual = rate * (rsa / 1000) * mult;
    } else { // pct_of_base_annual_premium (waiver of premium)
      if (age + ppt > 70) { no('Waiver of premium needs entry age + premium-paying term <= 70.'); continue; }
      annual = (rate / 100) * baseAnnualPremium * mult;
    }
    const cat = r.rider_category;
    const capPct = r.max_premium_pct_of_base_premium ?? (cat === 'health' ? 100 : 30);
    const total = (categoryTotals[cat] ?? 0) + annual;
    if (total > (capPct / 100) * baseAnnualPremium + 1e-9) { no(`Rider premiums in this category would exceed ${capPct}% of the base premium.`); continue; }
    categoryTotals[cat] = total;
    priced.push({ rider_id: r.rider_id, name: r.rider_name, category: cat, sum_assured: rsa, annual_premium: round2(annual), years, pays_until_age: age + years, included_free: false });
  }
  return { riders: priced, rejected };
}

/** Quote a non-linked product. */
export function quoteNonLinked({ productId, age, gender, smoker, sumAssured, termYears, paymentOption = 'regular', mode = 'monthly', riders = [] }) {
  const product = getProduct(productId);
  if (!product) return unavailable('unknown_product', 'Unknown product.');
  if (isUlip(product)) return unavailable('wrong_engine', 'ULIPs are priced by ulipEstimator.');
  if (age < product.min_entry_age || age > product.max_entry_age) return unavailable('age_out_of_range', `Entry age must be ${product.min_entry_age}-${product.max_entry_age}.`);
  if (!product.premium_payment_options.split(';').includes(paymentOption)) return unavailable('payment_option_not_offered', `${paymentOption} is not offered on this product.`);
  if (paymentOption !== 'single' && !product.premium_modes.split(';').includes(mode)) return unavailable('mode_not_offered', `${mode} mode is not offered.`);
  if (!(sumAssured >= product.min_sum_assured_inr) || sumAssured > product.max_sum_assured_inr) return unavailable('sum_assured_out_of_range', `Sum assured must be between ${product.min_sum_assured_inr} and ${product.max_sum_assured_inr}.`);
  if ((sumAssured - product.min_sum_assured_inr) % product.sum_assured_step_inr !== 0) return unavailable('sum_assured_step', `Sum assured must move in steps of ${product.sum_assured_step_inr}.`);
  if (age + termYears > product.max_maturity_age) return unavailable('maturity_age_exceeded', `Age + term cannot exceed ${product.max_maturity_age}.`);
  const rate = lookupRate(productId, paymentOption, age, termYears, gender, smoker);
  if (rate == null) return unavailable('rate_not_available', 'This combination of payment option, age, term, gender and smoker status is not in the official rate table.',
    { allowed_terms: availableTerms(productId, paymentOption, age, gender, smoker) });
  const factor = bandFactor(product, sumAssured);
  if (factor == null) return unavailable('no_band', 'No sum-assured band matches.');
  const ppt = payingTerm(paymentOption, termYears);
  const baseAnnual = rate * (sumAssured / 1000) * factor;
  const single = paymentOption === 'single';
  const n = single ? 0 : INSTALMENTS_PER_YEAR[mode];
  const mf = single ? null : modalFactor(product, mode);
  const baseInstalment = roundHalfUp(single ? baseAnnual : baseAnnual * mf);
  const { riders: rp, rejected } = priceRiders({ product, riderRequests: riders, age, smoker, baseSa: sumAssured, baseAnnualPremium: baseAnnual, payOption: paymentOption, ppt });
  const riderOut = rp.map(r => ({ ...r, instalment: roundHalfUp(r.annual_premium * (single ? 1 : mf)) }));
  const totalInstalment = baseInstalment + sum(riderOut.map(r => r.instalment));
  const annualOutflow = single ? 0 : totalInstalment * n;
  const totalPremiums = single ? baseInstalment : baseInstalment * n * ppt + sum(riderOut.map(r => r.instalment * n * r.years));
  return {
    available: true, product_id: productId, product_name: product.product_name, product_type: product.product_type, variant: product.variant,
    inputs: { age, gender, smoker_status: smoker, sum_assured: sumAssured, policy_term_years: termYears, payment_option: paymentOption, mode: single ? 'single' : mode },
    sum_assured: sumAssured, policy_term_years: termYears, payment_option: paymentOption, mode: single ? 'single' : mode,
    premium_paying_term_years: ppt,
    rate_per_1000_sa: rate, rate_source: { file: 'premium_rates.csv', key: rateKey(productId, paymentOption, age, termYears, gender, smoker) },
    sa_band_factor: factor, modal_factor: mf,
    base_annual_premium: round2(baseAnnual), base_instalment: baseInstalment,
    riders: riderOut, rejected_riders: rejected,
    total_instalment: totalInstalment, instalments_per_year: n,
    annual_outflow: annualOutflow, monthly_equivalent: single ? null : round2((totalInstalment * n) / 12),
    single_premium: single ? baseInstalment : null,
    total_premiums_over_term: totalPremiums,
    notes: ['Taxes are not modelled. Premiums are fictional and for the hackathon only.'],
  };
}

/** Largest sum assured (multiple of step) whose monthly-equivalent premium fits `budgetMonthly`. Band jumps are handled per band. */
export function maxAffordableSum({ productId, age, gender, smoker, termYears, paymentOption, mode = 'monthly', budgetMonthly, capSa }) {
  const p = getProduct(productId);
  const rate = lookupRate(productId, paymentOption, age, termYears, gender, smoker);
  if (!p || rate == null) return null;
  const hi = Math.min(capSa ?? Infinity, p.max_sum_assured_inr);
  const mf = paymentOption === 'single' ? 1 : modalFactor(p, mode) * INSTALMENTS_PER_YEAR[mode];
  let best = null;
  for (const b of p.sa_band_factors) {
    const bandHi = Math.min(b.max_sa_inr ?? Infinity, hi), bandLo = Math.max(b.min_sa_inr, p.min_sum_assured_inr);
    if (bandHi < bandLo) continue;
    const perUnit = (rate / 1000) * b.factor * mf / 12; // monthly cost per Rs 1 of SA
    let sa = Math.min(bandHi, budgetMonthly / perUnit);
    sa = p.min_sum_assured_inr + Math.floor(Number(((sa - p.min_sum_assured_inr) / p.sum_assured_step_inr).toFixed(9))) * p.sum_assured_step_inr;
    for (let guard = 0; sa >= bandLo && guard < 5; guard++, sa -= p.sum_assured_step_inr) {
      const q = quoteNonLinked({ productId, age, gender, smoker, sumAssured: sa, termYears, paymentOption, mode });
      if (q.available && q.monthly_equivalent <= budgetMonthly + 1e-9) { if (!best || sa > best) best = sa; break; }
    }
  }
  return best;
}

/** Decreasing-cover illustration for the loan-cover product (cover falls like an amortising loan). */
export function decreasingCoverSchedule(initialSa, termYears, ratePct = 9) {
  const i = ratePct / 100, n = termYears;
  return Array.from({ length: n + 1 }, (_, k) => ({ year: k, cover: Math.round(initialSa * ((Math.pow(1 + i, n) - Math.pow(1 + i, k)) / (Math.pow(1 + i, n) - 1))) }));
}
