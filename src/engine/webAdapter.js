// Translation layer between the web app (Member B's screens, camelCase view-models) and the engine.
// Pure functions: no Express, no database. Every number still comes from the engine / official data.
import { products, riders, getProduct, getRider, isUlip, availableTerms, availablePaymentOptions, ulipFunds, assumptionDefaults } from './data.js';
import { runAssessment, calculateCover } from './assessment.js';
import { normalizeProfile, validateProfile, isWebForm } from './profile.js';
import { sliderConfig, priceSelection, explore } from './explorer.js';
import { saMultiples, ulipTerms, paymentRuleOk } from './ulipEstimator.js';
import { simulateLifeEvent, SCENARIO_DEFAULTS } from './lifeEventSimulator.js';
import { matchProducts } from './productMatcher.js';
import { fmtInr, sum } from './utils.js';

export const FREQUENCY_TO_MODE = { Annual: 'annual', 'Half-Yearly': 'half_yearly', Quarterly: 'quarterly', Monthly: 'monthly',
  annual: 'annual', half_yearly: 'half_yearly', quarterly: 'quarterly', monthly: 'monthly' };
export const MODE_TO_FREQUENCY = { annual: 'Annual', half_yearly: 'Half-Yearly', quarterly: 'Quarterly', monthly: 'Monthly', single: 'Single premium' };
const shortType = t => (t === 'Term Life' ? 'Term' : t);
const modeOf = f => FREQUENCY_TO_MODE[f] ?? 'monthly';
const joinText = (...xs) => xs.filter(Boolean).join(' ');

// ---------- catalogue ----------
function minMaxTerms(p) {
  if (p.min_policy_term_years != null) return [p.min_policy_term_years, p.max_policy_term_years];
  return [null, null]; // whole life: term runs to a fixed age
}
export function catalogue() {
  return products.map(p => {
    const ulip = isUlip(p);
    const mults = ulip ? [...p.sa_multiple_of_annual_premium.entry_age_upto_44, ...p.sa_multiple_of_annual_premium.entry_age_45_plus] : [];
    const [minT, maxT] = minMaxTerms(p);
    return {
      productId: p.product_id, productName: p.product_name, productType: shortType(p.product_type), productCategory: p.product_type, variant: p.variant, participation: p.participation,
      summary: p.plain_language_summary, description: p.plain_language_summary, beginnerExplanation: p.plain_language_summary,
      benefits: joinText(p.death_benefit && `Death benefit: ${p.death_benefit}`, p.maturity_benefit && `Maturity: ${p.maturity_benefit}`, p.survival_benefits && `Survival benefits: ${p.survival_benefits}`, p.key_features && `Features: ${p.key_features}`),
      exclusions: joinText(p.key_exclusions, p.surrender_and_lock_in && `Surrender / lock-in: ${p.surrender_and_lock_in}`, p.medical_underwriting && `Underwriting: ${p.medical_underwriting}`),
      deathBenefit: p.death_benefit, maturityBenefit: p.maturity_benefit, survivalBenefits: p.survival_benefits, keyFeatures: p.key_features, keyExclusions: p.key_exclusions,
      surrenderAndLockIn: p.surrender_and_lock_in, medicalUnderwriting: p.medical_underwriting, lockInYears: p.lock_in_years,
      minEntryAge: p.min_entry_age, maxEntryAge: p.max_entry_age, maxMaturityAge: p.max_maturity_age, nriEligible: !!p.nri_eligible, minAnnualIncome: p.min_annual_income_inr,
      minSumAssured: ulip ? p.min_annual_premium_inr * Math.min(...mults) : p.min_sum_assured_inr,
      maxSumAssured: ulip ? p.max_annual_premium_inr * Math.max(...mults) : p.max_sum_assured_inr,
      sumAssuredStep: ulip ? null : p.sum_assured_step_inr, minTenure: minT, maxTenure: maxT,
      premiumPaymentOptions: p.premium_payment_options.split(';'), premiumFrequencies: p.premium_modes.split(';').map(m => MODE_TO_FREQUENCY[m] ?? m),
      minAnnualPremium: p.min_annual_premium_inr ?? null, maxAnnualPremium: p.max_annual_premium_inr ?? null,
      availableRiders: (p.riders_allowed ?? []).map(id => getRider(id)).filter(Boolean).map(r => ({ riderId: r.rider_id, riderName: r.rider_name, category: r.rider_category, description: r.benefit })),
      ulipFunds: ulip ? ulipFunds.filter(f => f.available_on_product_ids.includes(p.product_id)).map(f => ({ fundId: f.fund_id, fundName: f.fund_name, riskLevel: f.risk_level, fmcPct: f.fmc_pct_pa })) : [],
    };
  });
}

// ---------- evaluate ----------
const pctStr = x => `${x}%`;
export function assumptionRows(r) {
  const a = r.assumptions_used, h = r.hlv, n = r.needs, g = r.protection_gap;
  return [
    ['Retirement age (income stops)', `${a.retirement_age} years`],
    ['Discount rate (post-tax return on payout)', pctStr(a.post_tax_return_on_payout_pct_pa)],
    ['Income growth used', pctStr(h.inputs.income_growth_pct)],
    ["Insured's own spending removed from income (HLV)", pctStr(h.assumptions.self_consumption_share_pct)],
    ['General inflation', pctStr(a.general_inflation_pct_pa)],
    ['Education inflation', pctStr(a.education_inflation_pct_pa)],
    ["Household expenses that stop after death", pctStr(a.household_expense_share_of_deceased_pct)],
    ['Emergency fund', `${a.emergency_fund_months} months of expenses`],
    ['Final expenses', fmtInr(a.final_expenses_inr)],
    ['Dependants supported for', n.support_years ? `${n.support_years} years (${n.support_driver})` : 'No dependants'],
    ['Life expectancy used for dependants', `${a.life_expectancy_age} years`],
    ['Required cover', `${({ needs: 'Needs approach (HLV is a cross-check)', hlv: 'Human Life Value', max: 'Higher of HLV and Needs', average: 'Average of HLV and Needs' })[g.required_basis] ?? g.required_basis}, rounded up to the next ₹5,00,000`],
    ['Employer group cover counted as existing', a.count_employer_group_cover ? 'Yes' : 'No'],
    ['Retirement savings (EPF/PPF/NPS) counted as available', a.count_retirement_savings_as_available_assets ? 'Yes' : 'No'],
    ['Retirement goals counted in Needs', n.assumptions.include_retirement_goals ? 'Yes' : 'No (they fund your own retirement)'],
  ].map(([key, value]) => ({ key, value }));
}

export function toCalculation(r) {
  const { hlv, needs, protection_gap: g } = r;
  return {
    hlvCover: hlv.human_life_value, needsCover: needs.net_needs, recommendedRequiredCover: g.required_cover,
    existingLifeCover: g.existing_cover_total, protectionGap: g.additional_cover_required, overInsuredBy: g.over_insured_by, status: g.status,
    grossNeeds: needs.gross_needs, usableAssets: needs.usable_assets,
    needsBreakdown: [
      ...needs.components.map(c => ({ key: c.key, label: c.label, amount: c.amount, type: 'need', detail: c.detail })),
      { key: 'assets', label: 'Less: usable savings & investments', amount: needs.usable_assets, type: 'deduction', detail: 'Retirement savings are not counted unless switched on' },
    ],
    assumptions: assumptionRows(r),
    explanations: { hlv: hlv.explanation, needs: needs.explanation, protectionGap: g.explanation },
    goals: needs.goals, supportYears: needs.support_years, requiredBasis: g.required_basis,
    hlvCrossCheck: g.hlv_cross_check, existingCoverBreakdown: { individual: g.existing_individual_cover, employerGroup: g.employer_cover_counted },
  };
}

export function toRecommendation(card, profile) {
  const p = getProduct(card.product_id);
  const cfg = sliderConfig(card.product_id, profile);
  const ulip = isUlip(p);
  let terms;
  if (ulip) terms = cfg.policy_terms;
  else terms = [...new Set(Object.values(cfg.terms_by_payment_option).flat())].sort((a, b) => a - b);
  const mults = ulip ? saMultiples(p, profile.age) : [];
  return {
    productId: card.product_id, productName: card.product_name, productType: shortType(card.product_type), productCategory: card.product_type, variant: card.variant, role: card.role,
    rank: card.rank, score: card.score, scoreBreakdown: card.score_breakdown,
    matchReason: card.reasons.join(' '), tradeOffs: card.warnings.length ? card.warnings.join(' ') : null, exclusions: p.key_exclusions,
    reasons: card.reasons, warnings: card.warnings,
    recommendedSumAssured: card.sum_assured, recommendedTenure: card.policy_term_years, paymentOption: card.payment_option, paymentFrequency: MODE_TO_FREQUENCY[card.mode] ?? card.mode,
    monthlyPremium: card.monthly_premium, withinBudget: card.within_budget, coveragePctOfTarget: card.coverage_of_target_pct, targetCover: card.target_cover,
    minSumAssured: ulip ? p.min_annual_premium_inr * Math.min(...mults) : cfg.sum_assured.min,
    maxSumAssured: ulip ? Math.min(p.max_annual_premium_inr * Math.max(...mults), cfg.max_new_cover_by_underwriting_rules) : cfg.sum_assured.max,
    sumAssuredStep: ulip ? null : cfg.sum_assured.step,
    minTenure: terms.length ? Math.min(...terms) : null, maxTenure: terms.length ? Math.max(...terms) : null,
    availableRiders: cfg.riders.map(r => ({ riderId: r.rider_id, riderName: r.name, category: r.category, description: r.benefit })),
    benefits: card.benefits, payments: card.payment_options, quote: card.quote, coverRule: card.cover_rule ?? null,
  };
}

export function evaluateWeb(form, opts = {}) {
  const mode = opts.mode ?? modeOf(form.paymentFrequency ?? 'Monthly');
  const result = runAssessment(form, { ...opts, mode });
  if (!result.valid) return { valid: false, validation: result.validation };
  const profile = normalizeProfile(form, opts);
  const P = result.products;
  return {
    valid: true, calculation: toCalculation(result),
    recommendations: P.shortlist.map(c => toRecommendation(c, profile)),
    gapClosure: P.gap_closure,
    budgetFallback: P.budget_fallback,
    basket: { protection: P.recommended_basket.protection?.product_id ?? null, goalOrSavings: P.recommended_basket.goal_or_savings?.product_id ?? null, budgetUsedMonthly: P.recommended_basket.budget_used_monthly },
    notRecommended: P.ineligible.map(i => ({ productId: i.product_id, productName: i.product_name, reasons: i.reasons })),
    message: P.message, validation: result.validation, chart: result.chart,
  };
}

// ---------- quote (Stage 3 sliders) ----------
const floor100k = x => Math.floor(x / 100000) * 100000;
function riderRequests(product, riderIds, baseSa, who, mode, tenure, option, run) {
  // The web UI picks riders by id only, so the rider cover defaults to the largest cover the rider rules allow (<= base cover),
  // halved until the rider premium cap is respected. The cover used is returned so the UI can show it.
  const reqs = [];
  for (const id of riderIds) {
    const r = getRider(id);
    if (!r || r.rate_basis !== 'per_1000_rider_sa') { reqs.push({ rider_id: id }); continue; }
    const maxSa = Math.max(r.min_rider_sa_inr, floor100k(Math.min(r.max_rider_sa_inr, (baseSa * r.max_rider_sa_pct_of_base_sa) / 100)));
    let chosen = maxSa;
    for (const f of [1, 0.5, 0.25, 0.125]) {
      const sa = Math.max(r.min_rider_sa_inr, floor100k(maxSa * f));
      const t = run([...reqs, { rider_id: id, sum_assured: sa }]);
      if (t.available && t.riders.some(x => x.rider_id === id)) { chosen = sa; break; }
      chosen = sa;
    }
    reqs.push({ rider_id: id, sum_assured: chosen });
  }
  return reqs;
}

function choosePayment(product, who, tenure, sa, premium, mode) {
  const opts = product.premium_payment_options.split(';');
  if (isUlip(product)) {
    const ok = opts.filter(o => o !== 'single' && paymentRuleOk(product, o, tenure));
    return ok.includes('regular') ? 'regular' : ok[0] ?? opts[0];
  }
  const cands = [];
  for (const o of opts.filter(x => x !== 'single')) {
    if (!availableTerms(product.product_id, o, who.age, who.gender, who.smoker).includes(tenure)) continue;
    const q = priceSelection(product.product_id, who, { sum_assured: sa, policy_term_years: tenure, payment_option: o, mode });
    if (q.available) cands.push({ o, out: q.annual_outflow });
  }
  if (cands.length) return cands.sort((a, b) => a.out - b.out)[0].o;
  return opts.includes('regular') ? 'regular' : opts[0];
}

export function toQuote(q, extra = {}) {
  if (!q.available) return { available: false, reason: q.reason, code: q.code, allowedTerms: q.allowed_terms, ...extra };
  const riderPremium = sum((q.riders ?? []).map(r => r.instalment));
  const out = {
    available: true, productId: q.product_id, productName: q.product_name, productType: shortType(q.product_type),
    paymentFrequency: MODE_TO_FREQUENCY[q.mode] ?? q.mode, mode: q.mode, paymentOption: q.payment_option, premiumPayingTermYears: q.premium_paying_term_years,
    sumAssured: q.sum_assured, tenure: q.policy_term_years,
    basePremium: q.base_instalment, riderPremium, totalPremium: q.total_instalment,
    instalmentsPerYear: q.instalments_per_year, annualOutflow: q.annual_outflow, monthlyEquivalent: q.monthly_equivalent, singlePremium: q.single_premium,
    totalPremiumsOverTerm: q.total_premiums_over_term,
    ratePer1000: q.rate_per_1000_sa ?? null, rateSource: q.rate_source ?? null, bandFactor: q.sa_band_factor ?? null, modalFactor: q.modal_factor ?? null,
    riders: (q.riders ?? []).map(r => ({ riderId: r.rider_id, riderName: r.name, sumAssured: r.sum_assured, annualPremium: r.annual_premium, instalment: r.instalment, payUntilAge: r.pays_until_age, includedFree: r.included_free })),
    rejectedRiders: (q.rejected_riders ?? []).map(r => ({ riderId: r.rider_id, reason: r.reason })),
    coverSchedule: q.cover_schedule ?? null, notes: q.notes, ...extra,
  };
  if (q.projections) {
    const low = q.projections[0];
    const fund = ulipFunds.find(f => f.fund_id === q.inputs.fund_id);
    out.ulipBreakdown = {
      fundId: fund?.fund_id, fundName: fund?.fund_name, fundRisk: fund?.risk_level, fmcPct: fund?.fmc_pct_pa,
      annualisedPremium: q.inputs.annualised_premium, saMultiple: q.inputs.sa_multiple, lockInYears: q.lock_in_years,
      mortalityCharge: low.charges.mortality, allocationCharges: low.charges.premium_allocation, adminCharges: low.charges.policy_admin,
      chargesNote: `Total charges deducted over the policy term in the ${low.gross_return_pct}% gross-return illustration.`,
      projections: q.projections.map(p => ({ grossReturnPct: p.gross_return_pct, maturityValue: p.maturity_value, totalPremiumsPaid: p.total_premiums_paid, charges: p.charges, series: p.series })),
      guaranteed: false,
    };
  }
  return out;
}

export function quoteWeb(body) {
  const { productId, sumAssured, tenure, paymentFrequency = 'Annual', riderIds = [], assessment, paymentOption } = body;
  const product = getProduct(productId);
  if (!product) return { available: false, code: 'unknown_product', reason: `Unknown product ${productId}.` };
  const profile = assessment && Object.keys(assessment).length ? normalizeProfile(assessment) : null;
  const who = profile ? { age: profile.age, gender: profile.gender, smoker: profile.derived.smoker, riskAppetite: profile.preferences.risk_appetite }
    : { age: Number(body.age), gender: String(body.gender ?? '').toLowerCase(), smoker: body.smoker === true || body.smoker === 'true' ? 'smoker' : 'non_smoker', riskAppetite: 'medium' };
  if (!Number.isInteger(who.age) || !['male', 'female'].includes(who.gender)) return { available: false, code: 'profile_incomplete', reason: 'Complete the assessment (age and gender) to see official premiums.' };
  const mode = modeOf(paymentFrequency);
  let term = Number(tenure);
  const toAge = /^to_age_(\d+)$/.exec(product.allowed_policy_terms ?? '');
  if (toAge) term = Number(toAge[1]) - who.age; // whole-life: the term is fixed by age, the slider does not apply
  const ulip = isUlip(product);
  let sel;
  let baseSa = Number(sumAssured);
  if (ulip) {
    const m = Math.max(...saMultiples(product, who.age));
    const premium = Math.min(product.max_annual_premium_inr, Math.max(product.min_annual_premium_inr, Math.round(baseSa / m / 1000) * 1000));
    baseSa = premium * m;
    sel = { annual_premium: premium, sa_multiple: m, policy_term_years: term, mode };
  } else sel = { sum_assured: baseSa, policy_term_years: term, mode };
  sel.payment_option = paymentOption && product.premium_payment_options.split(';').includes(paymentOption) ? paymentOption : choosePayment(product, who, term, baseSa, sel.annual_premium, mode);
  const run = rq => priceSelection(productId, who, { ...sel, riders: rq });
  sel.riders = riderRequests(product, riderIds, baseSa, who, mode, term, sel.payment_option, run);
  const q = profile ? explore(productId, profile, sel) : priceSelection(productId, who, sel);
  const extra = { underwritingChecked: !!profile, riderCoverNote: riderIds.length ? 'Rider cover defaults to the largest amount the rider rules allow (not above your base cover), reduced until the rider premium cap is met.' : undefined };
  if (!q.available) {
    const reason = q.code === 'rate_not_available'
      ? `A ${term}-year ${product.product_name} policy (${sel.payment_option.replace('_', ' ')}) is not in the official rate table for this age, gender and smoker status.` + (q.allowed_terms?.length ? ` Available tenures: ${q.allowed_terms[0]}–${q.allowed_terms.at(-1)} years.` : '')
      : q.reason;
    return toQuote({ ...q, reason }, extra);
  }
  if (profile) { const b = profile.preferences.monthly_premium_budget_inr; extra.withinBudget = q.monthly_equivalent == null ? null : q.monthly_equivalent <= b; extra.monthlyBudget = b; }
  return toQuote(q, extra);
}

// ---------- life events ----------
export function eventFromWeb(eventType, delta, profile) {
  const d = Number(delta) || 0;
  const notes = [];
  switch (eventType) {
    case 'marriage':
      notes.push(`Spouse age assumed equal to yours (${profile.age}); the amount entered is treated as the spouse's annual income (0 = not working).`);
      if (d > 0) notes.push("A working spouse's income is assumed to cover part of the household expenses, which can reduce the cover your family needs.");
      return { ev: { type: 'marriage', spouse_age: profile.age, spouse_working: d > 0, spouse_annual_income_inr: d }, notes };
    case 'child': return { ev: { type: 'child', child_age: 0, education_goal_today_inr: d > 0 ? d : undefined }, notes: [d > 0 ? 'The amount entered is used as the child education goal (today\'s cost).' : 'No amount entered: the dataset\'s median child-education goal is used.'] };
    case 'home_loan':
      if (!(d > 0)) return { error: 'Enter the new home-loan amount (₹) to simulate this event.' };
      return { ev: { type: 'home_loan', amount_inr: d }, notes: ['Loan rate and term default to the dataset medians.'] };
    case 'income_increase':
      if (!(d > 0)) return { error: 'Enter the annual income increase (₹) to simulate this event.' };
      return { ev: { type: 'income_change', new_annual_income_inr: profile.annual_income_inr + d }, notes: [`Annual income raised by ${fmtInr(d)}.`] };
    case 'education_goal': return { ev: { type: 'education_goal', education_goal_today_inr: d > 0 ? d : undefined }, notes: [] };
    default: return { error: `Unknown life event "${eventType}".` };
  }
}

export function simulateWeb({ baseAssessment, eventType, eventDelta }, opts = {}) {
  const v = validateProfile(baseAssessment ?? {}, opts);
  if (!v.valid) return { valid: false, validation: v };
  const profile = normalizeProfile(baseAssessment, opts);
  const mapped = eventFromWeb(eventType, eventDelta, profile);
  if (mapped.error) return { valid: true, error: mapped.error };
  const mode = modeOf(baseAssessment.paymentFrequency ?? 'Monthly');
  const sim = simulateLifeEvent(baseAssessment, mapped.ev, { ...opts, mode, withProducts: true });
  const after = sim.after_products;
  const afterProfile = applyProfile(baseAssessment, mapped.ev, opts);
  return {
    valid: true, eventType,
    beforeGap: sim.before.additional_cover_required, afterGap: sim.after.additional_cover_required,
    beforeHlv: sim.before.hlv, afterHlv: sim.after.hlv, beforeNeeds: sim.before.needs, afterNeeds: sim.after.needs,
    beforeRequiredCover: sim.before.required_cover, afterRequiredCover: sim.after.required_cover,
    delta: sim.delta, chart: sim.chart, notes: [...mapped.notes, ...sim.notes], disclaimer: sim.disclaimer,
    afterRecommendations: after.shortlist.map(c => toRecommendation(c, afterProfile)),
  };
}
import { applyEvent } from './lifeEventSimulator.js';
function applyProfile(raw, ev, opts) { return applyEvent(normalizeProfile(raw, opts), ev).profile; }
