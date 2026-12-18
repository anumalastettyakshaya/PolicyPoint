// Rule-based, explainable product matching. No AI, no hidden weights: every point has a stated reason.
//   Tier 1  Protection (Term Life):    sized to the protection gap, within the monthly budget
//   Tier 2  Goal/Savings (Whole Life, Endowment, ULIP): sized to savings goals, using budget left after protection
// Score (0-100) = protection fit (0-40) + budget fit (0-25) + purpose fit (0-25) + tenure fit (0-10).
import { products, availableTerms, availablePaymentOptions, getProduct, isUlip } from './data.js';
import { basicEligibility, coverCapacity, isTerm } from './eligibility.js';
import { quoteNonLinked, maxAffordableSum } from './premiumEstimator.js';
import { quoteUlip, ulipTerms, paymentRuleOk, saMultiples, defaultFundId } from './ulipEstimator.js';
import { supportYears } from './needsCalculator.js';
import { resolveAssumptions } from './profile.js';
import { nearest, parseAllowedTerms, fmtInr, round2 } from './utils.js';

const SAVINGS_GOALS = new Set(['child_education', 'child_marriage', 'house_purchase', 'parents_care']);
const inr = fmtInr;

function targetTerm(product, profile, A, goalHorizon) {
  const pref = profile.preferences.preferred_policy_term_years;
  if (pref) return pref;
  if (isTerm(product)) {
    const sup = supportYears(profile, A).years;
    return sup > 0 ? sup : Math.max(10, A.retirement_age - profile.age);
  }
  return goalHorizon ?? 15;
}

function optionsFor(product, profile, ctx) {
  const opts = product.premium_payment_options.split(';').filter(o => o !== 'single' || ctx.allowSinglePay);
  return opts.length ? opts : product.premium_payment_options.split(';');
}

/** Best (option, term, SA) for a non-linked product given a cover target and monthly budget. */
function bestNonLinked(product, ctx, { targetSa, budget, capacity, termTarget }) {
  const p = ctx.profile, smoker = p.derived.smoker;
  const cands = [];
  const fails = [];
  for (const option of optionsFor(product, p, ctx)) {
    const terms = availableTerms(product.product_id, option, p.age, p.gender, smoker);
    if (!terms.length) { fails.push(`${option}: not available at your age/profile in the official rate table.`); continue; }
    const term = nearest(terms, termTarget);
    const capSa = Math.min(targetSa, capacity.max_new_cover, product.max_sum_assured_inr);
    if (capSa < product.min_sum_assured_inr) { fails.push(`Cover limit (${inr(capSa)}) is below the product minimum (${inr(product.min_sum_assured_inr)}).`); continue; }
    const sa = maxAffordableSum({ productId: product.product_id, age: p.age, gender: p.gender, smoker, termYears: term, paymentOption: option, mode: ctx.mode, budgetMonthly: budget, capSa });
    if (sa == null || sa < product.min_sum_assured_inr) {
      const minQ = quoteNonLinked({ productId: product.product_id, age: p.age, gender: p.gender, smoker, sumAssured: product.min_sum_assured_inr, termYears: term, paymentOption: option, mode: ctx.mode });
      fails.push(minQ.available ? `Minimum cover ${inr(product.min_sum_assured_inr)} costs about ${inr(minQ.monthly_equivalent ?? minQ.single_premium)}/month, above the ${inr(budget)} available.` : minQ.reason);
      continue;
    }
    const q = quoteNonLinked({ productId: product.product_id, age: p.age, gender: p.gender, smoker, sumAssured: sa, termYears: term, paymentOption: option, mode: ctx.mode });
    if (q.available) cands.push({ q, option, term, sa });
  }
  cands.sort((a, b) => b.sa - a.sa || a.q.monthly_equivalent - b.q.monthly_equivalent);
  return { best: cands[0] ?? null, cands, fails };
}

function bestUlip(product, ctx, { budget, capacity, termTarget }) {
  const p = ctx.profile, smoker = p.derived.smoker;
  if (budget * 12 < product.min_annual_premium_inr) return { fail: `Needs at least ${inr(product.min_annual_premium_inr)} a year (${inr(Math.ceil(product.min_annual_premium_inr / 12))}/month); ${inr(budget)}/month is available.` };
  const terms = ulipTerms(product, p.age);
  const optList = product.premium_payment_options.split(';').filter(o => o !== 'single' || ctx.allowSinglePay);
  if (!optList.length) return { fail: 'Single-premium plan: needs a one-time lump sum, which does not fit a monthly budget.' };
  const premium = Math.min(product.max_annual_premium_inr, Math.floor((budget * 12) / 1000) * 1000);
  let best = null;
  for (const option of optList) {
    const okTerms = terms.filter(t => paymentRuleOk(product, option, t));
    if (!okTerms.length) continue;
    const term = nearest(okTerms, termTarget);
    const mult = saMultiples(product, p.age).filter(m => premium * m <= capacity.max_new_cover).sort((a, b) => b - a)[0];
    if (mult == null) continue;
    const q = quoteUlip({ productId: product.product_id, age: p.age, gender: p.gender, smoker, annualPremium: premium, saMultiple: mult, termYears: term, paymentOption: option, mode: ctx.mode, fundId: defaultFundId(product.product_id, p.preferences.risk_appetite), riskAppetite: p.preferences.risk_appetite });
    if (q.available && (!best || q.sum_assured > best.q.sum_assured)) best = { q, option, term, sa: q.sum_assured };
  }
  return best ? { best } : { fail: 'Cover cap leaves no room for this ULIP.' };
}

function tenureScore(term, profile, A, product) {
  const pref = profile.preferences.preferred_policy_term_years;
  if (pref) { const d = Math.abs(term - pref); return d === 0 ? [10, `Term matches your preferred ${pref} years.`] : d <= 5 ? [6, `Term of ${term} years is close to your preferred ${pref}.`] : [3, `Term of ${term} years differs from your preferred ${pref}.`]; }
  const horizon = Math.max(10, supportYears(profile, A).years || A.retirement_age - profile.age);
  return term >= Math.min(horizon, product.max_policy_term_years ?? horizon) ? [10, `Term covers your ${horizon}-year family-support horizon.`] : [5, `Term of ${term} years is shorter than your ${horizon}-year family-support horizon.`];
}

function purposeScore(product, ctx, extra) {
  const p = ctx.profile, d = p.derived, risk = p.preferences.risk_appetite, gap = ctx.gap, v = product.variant;
  const hasGap = gap > 0;
  switch (v) {
    case 'level_term': return hasGap ? [25, 'Pure protection: the most cover for each rupee of premium.'] : [5, 'You already meet your cover requirement.'];
    case 'increasing_cover_term': return hasGap ? [20, 'Cover rises over time, helping offset inflation.'] : [4, 'You already meet your cover requirement.'];
    case 'return_of_premium_term': return hasGap ? [14, 'Pure protection plus premiums back at maturity; costs more than level term.'] : [3, 'You already meet your cover requirement.'];
    case 'small_cover_level_term': { const fits = gap <= product.max_sum_assured_inr; return [fits ? 22 : 8, fits ? 'Small-cover term plan that fits your cover need.' : 'Cover limit of this plan is below your need.']; }
    case 'decreasing_cover_term': { const share = ctx.calc.protection_gap.required_cover ? d.totalLiabilities / ctx.calc.protection_gap.required_cover : 0; return d.totalLiabilities > 0 ? [share >= 0.4 ? 22 : 12, 'Cover shrinks with your loan balance, matching a loan-protection need.'] : [0, 'No outstanding loans to protect.']; }
    case 'child_endowment_with_premium_waiver': return [25, 'Funds your child goals; premiums are waived if the parent dies.'];
    case 'participating_money_back': case 'participating_endowment': case 'non_par_guaranteed_endowment': {
      let s = 12; const why = ['Disciplined savings with life cover.'];
      if (extra.goalCount > 0) { s += 6; why.push('You have goals that need money at a set time.'); }
      if (risk === 'low') { s += 4; why.push('Matches a low risk appetite.'); }
      return [Math.min(s, 25), why.join(' ')];
    }
    case 'non_par_whole_life_to_99': case 'participating_whole_life_to_100': {
      let s = 8; const why = ['Lifelong cover for legacy planning.'];
      if (!hasGap) { s += 10; why.push('Your protection need is already met, so lifelong cover adds legacy value.'); }
      if (p.annual_income_inr >= 2500000) { s += 4; why.push('Higher income supports the higher premium.'); }
      return [Math.min(s, 25), why.join(' ')];
    }
    default:
      if (isUlip(product)) return [risk === 'high' ? 20 : risk === 'medium' ? 14 : 4, risk === 'low' ? 'Market-linked: usually a poor fit for a low risk appetite.' : `Market-linked growth suits a ${risk} risk appetite.`];
      return [5, 'General fit.'];
  }
}

function benefits(product) {
  return { death_benefit: product.death_benefit, maturity_benefit: product.maturity_benefit, survival_benefits: product.survival_benefits,
    key_features: product.key_features, key_exclusions: product.key_exclusions, surrender_and_lock_in: product.surrender_and_lock_in, medical_underwriting: product.medical_underwriting };
}

function buildCard(product, ctx, role, pick, { target, budget, extra, protectionFocus }) {
  const p = ctx.profile, A = ctx.A;
  const q = pick.q, sa = q.sum_assured ?? q.inputs.sum_assured;
  const monthly = q.monthly_equivalent ?? null;
  // Protection plans are always measured against the full protection gap (so a small loan-cover plan cannot outrank real cover).
  const base = protectionFocus ? ctx.gap : target;
  const coverage = base > 0 ? Math.min(1, sa / base) : 1;
  const protection = Math.round(coverage * (protectionFocus ? 40 : 15));
  const within = monthly == null ? null : monthly <= budget + 1e-9;
  const budgetPts = within || within === null ? 25 : Math.round(25 * (budget / monthly));
  const [purposePts, purposeWhy] = purposeScore(product, ctx, extra);
  const [tenurePts, tenureWhy] = tenureScore(q.inputs.policy_term_years, p, A, product);
  const reasons = [purposeWhy,
    base > 0 ? `Offers ${inr(sa)} of cover${protectionFocus ? `, ${Math.round(coverage * 100)}% of your ${inr(ctx.gap)} protection gap` : `, ${Math.round(coverage * 100)}% of your ${inr(base)} goal amount`}.` : `Offers ${inr(sa)} of cover.`,
    monthly != null ? `Costs about ${inr(monthly)} a month (${ctx.mode}) from the official rate table.` : `One-time premium ${inr(q.single_premium)}.`, tenureWhy];
  const warnings = [];
  if (protectionFocus && coverage < 1) warnings.push(sa >= Math.min(target, product.max_sum_assured_inr) && target < ctx.gap ? `This plan is sized to ${product.variant === 'decreasing_cover_term' ? 'your loan balance' : 'its limit'}, so it covers ${Math.round(coverage * 100)}% of the overall gap.` : `Within your ${inr(budget)}/month budget this covers ${Math.round(coverage * 100)}% of the gap; raise the budget or term to close it.`);
  if (protectionFocus && sa >= product.max_sum_assured_inr && sa < ctx.gap) warnings.push(`This plan's maximum cover is ${inr(product.max_sum_assured_inr)}; combine it with another plan or speak to an advisor for the rest.`);
  if (protectionFocus && product.variant === 'decreasing_cover_term') warnings.push('Cover reduces over time like your loan balance; it protects the loan, not your family\'s living costs.');
  if (isUlip(product)) warnings.push('Market-linked: returns are not guaranteed. 5-year lock-in applies.');
  if (product.participation === 'par') warnings.push('Bonuses are non-guaranteed.');
  if (p.derived.smoker === 'smoker') warnings.push('Smoker rates applied.');
  if (p.health.conditions.length) warnings.push('Your declared health conditions may lead to extra underwriting or loading in real life; the supplied rate tables assume standard health.');
  if (pick.term !== (p.preferences.preferred_policy_term_years ?? pick.term)) warnings.push(`Preferred term of ${p.preferences.preferred_policy_term_years} years is not available here; nearest allowed term used.`);
  const score = protection + budgetPts + purposePts + tenurePts;
  return {
    product_id: product.product_id, product_name: product.product_name, product_type: product.product_type, variant: product.variant, role,
    score, score_breakdown: { protection_fit: protection, budget_fit: budgetPts, purpose_fit: purposePts, tenure_fit: tenurePts },
    sum_assured: sa, policy_term_years: q.inputs.policy_term_years, payment_option: q.inputs.payment_option, mode: q.inputs.mode,
    monthly_premium: monthly, within_budget: within, budget_available_monthly: round2(budget), target_cover: target, coverage_of_target_pct: Math.round(coverage * 100),
    quote: q, reasons, warnings, benefits: benefits(product),
    payment_options: pick.alternatives ?? [],
  };
}

function minimumPremiumFallback(ctx) {
  const { profile, A } = ctx;
  const candidates = [];

  for (const product of products) {
    if (basicEligibility(profile, product).length) continue;
    if (
      product.variant === 'child_endowment_with_premium_waiver' &&
      !profile.derived.childAges.some(age => age >= product.extra_rules.child_age_min && age <= product.extra_rules.child_age_max)
    ) continue;

    const capacity = coverCapacity(profile, product);
    if (isUlip(product)) {
      const annualPremium = product.min_annual_premium_inr;
      const multiples = saMultiples(product, profile.age)
        .filter(multiple => annualPremium * multiple <= capacity.max_new_cover)
        .sort((a, b) => a - b);
      if (!multiples.length) continue;

      for (const option of product.premium_payment_options.split(';').filter(o => o !== 'single' || ctx.allowSinglePay)) {
        for (const term of ulipTerms(product, profile.age).filter(t => paymentRuleOk(product, option, t))) {
          const quote = quoteUlip({
            productId: product.product_id,
            age: profile.age,
            gender: profile.gender,
            smoker: profile.derived.smoker,
            annualPremium,
            saMultiple: multiples[0],
            termYears: term,
            paymentOption: option,
            mode: ctx.mode,
            fundId: defaultFundId(product.product_id, profile.preferences.risk_appetite),
            riskAppetite: profile.preferences.risk_appetite,
          });
          if (quote.available && quote.monthly_equivalent != null) {
            candidates.push({ product, quote, term, option });
          }
        }
      }
      continue;
    }

    if (capacity.max_new_cover < product.min_sum_assured_inr) continue;
    for (const option of optionsFor(product, profile, ctx)) {
      const terms = availableTerms(
        product.product_id,
        option,
        profile.age,
        profile.gender,
        profile.derived.smoker,
      );
      for (const term of terms) {
        const quote = quoteNonLinked({
          productId: product.product_id,
          age: profile.age,
          gender: profile.gender,
          smoker: profile.derived.smoker,
          sumAssured: product.min_sum_assured_inr,
          termYears: term,
          paymentOption: option,
          mode: ctx.mode,
        });
        if (quote.available && quote.monthly_equivalent != null) {
          candidates.push({ product, quote, term, option });
        }
      }
    }
  }

  candidates.sort((a, b) =>
    a.quote.monthly_equivalent - b.quote.monthly_equivalent ||
    a.term - b.term ||
    a.product.product_name.localeCompare(b.product.product_name),
  );
  const cheapest = candidates[0];
  if (!cheapest) return null;

  const reason = `Your budget is ${inr(ctx.budgetTotal)}; the cheapest eligible plan starts at ${inr(cheapest.quote.monthly_equivalent)}/month.`;
  return {
    product_id: cheapest.product.product_id,
    product_name: cheapest.product.product_name,
    product_type: cheapest.product.product_type,
    min_sum_assured: cheapest.quote.sum_assured,
    policy_term_years: cheapest.term,
    payment_option: cheapest.option,
    monthly_premium: cheapest.quote.monthly_equivalent,
    quote: cheapest.quote,
    reason,
  };
}

function roundedCover(product, amount) {
  const steps = Math.ceil((amount - product.min_sum_assured_inr) / product.sum_assured_step_inr);
  return Math.max(product.min_sum_assured_inr, product.min_sum_assured_inr + steps * product.sum_assured_step_inr);
}

function longerTermOption(ctx, primary) {
  if (!primary || primary.monthly_premium == null) return null;
  const product = getProduct(primary.product_id);
  const capacity = coverCapacity(ctx.profile, product);
  const capSa = Math.min(ctx.gap, product.max_sum_assured_inr, capacity.max_new_cover);
  const terms = availableTerms(
    product.product_id,
    primary.payment_option,
    ctx.profile.age,
    ctx.profile.gender,
    ctx.profile.derived.smoker,
  ).filter(term => term > primary.policy_term_years);
  let best = null;

  for (const term of terms) {
    const sumAssured = maxAffordableSum({
      productId: product.product_id,
      age: ctx.profile.age,
      gender: ctx.profile.gender,
      smoker: ctx.profile.derived.smoker,
      termYears: term,
      paymentOption: primary.payment_option,
      mode: ctx.mode,
      budgetMonthly: ctx.budgetTotal,
      capSa,
    });
    if (sumAssured == null || sumAssured <= primary.sum_assured) continue;

    const quote = quoteNonLinked({
      productId: product.product_id,
      age: ctx.profile.age,
      gender: ctx.profile.gender,
      smoker: ctx.profile.derived.smoker,
      sumAssured,
      termYears: term,
      paymentOption: primary.payment_option,
      mode: ctx.mode,
    });
    if (!quote.available || quote.monthly_equivalent > ctx.budgetTotal) continue;
    if (!best || sumAssured > best.cover) {
      best = {
        product_id: product.product_id,
        product_name: product.product_name,
        policy_term_years: term,
        previous_cover: primary.sum_assured,
        cover: sumAssured,
        monthly_premium: quote.monthly_equivalent,
        quote,
      };
    }
  }
  return best;
}

function stackingOption(ctx, primary) {
  if (!primary || primary.monthly_premium == null) return null;
  const firstProduct = getProduct(primary.product_id);
  if (
    primary.sum_assured < firstProduct.max_sum_assured_inr ||
    primary.sum_assured >= ctx.gap
  ) return null;

  const remainingGap = ctx.gap - primary.sum_assured;
  let best = null;
  for (const product of products.filter(isTerm)) {
    if (product.product_id === firstProduct.product_id) continue;
    if (basicEligibility(ctx.profile, product).length) continue;
    const capacity = coverCapacity(ctx.profile, product, {
      total: primary.sum_assured,
      nonTerm: 0,
    });
    const secondCover = roundedCover(product, remainingGap);
    if (
      secondCover > product.max_sum_assured_inr ||
      secondCover > capacity.max_new_cover
    ) continue;

    for (const option of optionsFor(product, ctx.profile, ctx)) {
      const terms = availableTerms(
        product.product_id,
        option,
        ctx.profile.age,
        ctx.profile.gender,
        ctx.profile.derived.smoker,
      );
      for (const term of terms) {
        const quote = quoteNonLinked({
          productId: product.product_id,
          age: ctx.profile.age,
          gender: ctx.profile.gender,
          smoker: ctx.profile.derived.smoker,
          sumAssured: secondCover,
          termYears: term,
          paymentOption: option,
          mode: ctx.mode,
        });
        if (!quote.available || quote.monthly_equivalent == null) continue;
        const combinedCover = primary.sum_assured + secondCover;
        const candidate = {
          first_plan_id: firstProduct.product_id,
          first_plan_name: firstProduct.product_name,
          first_plan_cover: primary.sum_assured,
          second_plan_id: product.product_id,
          second_plan_name: product.product_name,
          second_plan_cover: secondCover,
          combined_cover: combinedCover,
          gap_remaining: Math.max(0, ctx.gap - combinedCover),
          monthly_premium: round2(primary.monthly_premium + quote.monthly_equivalent),
          within_budget: primary.monthly_premium + quote.monthly_equivalent <= ctx.budgetTotal,
        };
        if (
          !best ||
          Number(candidate.gap_remaining > 0) < Number(best.gap_remaining > 0) ||
          (candidate.gap_remaining === best.gap_remaining && candidate.monthly_premium < best.monthly_premium)
        ) best = candidate;
      }
    }
  }
  return best;
}

function gapClosure(ctx, primary) {
  const bestPlanCover = primary?.sum_assured ?? 0;
  const coveredPct = ctx.gap > 0
    ? Math.round((Math.min(ctx.gap, bestPlanCover) / ctx.gap) * 100)
    : 100;
  let budgetNeededMonthly = null;

  if (primary && ctx.gap > 0) {
    const product = getProduct(primary.product_id);
    const capacity = coverCapacity(ctx.profile, product);
    const sumAssured = roundedCover(product, ctx.gap);
    if (
      sumAssured <= product.max_sum_assured_inr &&
      sumAssured <= capacity.max_new_cover
    ) {
      const quote = quoteNonLinked({
        productId: product.product_id,
        age: ctx.profile.age,
        gender: ctx.profile.gender,
        smoker: ctx.profile.derived.smoker,
        sumAssured,
        termYears: primary.policy_term_years,
        paymentOption: primary.payment_option,
        mode: ctx.mode,
      });
      if (quote.available) budgetNeededMonthly = quote.monthly_equivalent;
    }
  }

  return {
    gap: ctx.gap,
    best_plan_cover: bestPlanCover,
    covered_pct: coveredPct,
    best_plan_product_id: primary?.product_id ?? null,
    best_plan_name: primary?.product_name ?? null,
    best_plan_term_years: primary?.policy_term_years ?? null,
    budget_needed_monthly: budgetNeededMonthly,
    longer_term_option: longerTermOption(ctx, primary),
    stacking_option: stackingOption(ctx, primary),
  };
}

/** Main entry. calc = result of calculators (needs .protection_gap). */
export function matchProducts(profile, calc, opts = {}) {
  const A = resolveAssumptions(opts.assumptions);
  const ctx = { profile, calc, A, gap: calc.protection_gap.additional_cover_required, mode: opts.mode ?? 'monthly', allowSinglePay: !!opts.allowSinglePay };
  const budgetTotal = opts.budgetMonthly ?? profile.preferences.monthly_premium_budget_inr;
  ctx.budgetTotal = budgetTotal;
  const ineligible = [], cards = [];
  const gap = ctx.gap;

  const goalsAll = calc.needs?.goals ?? [];
  const savingsGoals = goalsAll.filter(g => SAVINGS_GOALS.has(g.goal_type));
  const goalTotal = savingsGoals.reduce((s, g) => s + g.today_amount, 0);
  const goalYears = savingsGoals.map(g => Math.max(1, g.target_year - profile.derived.asOfYear)).sort((a, b) => a - b);
  const goalHorizon = goalYears.length ? goalYears[Math.floor(goalYears.length / 2)] : null;

  // ---- Tier 1: protection ----
  let primary = null;
  for (const product of products.filter(isTerm)) {
    const bad = basicEligibility(profile, product);
    if (gap <= 0) bad.push('No additional protection cover is required.');
    if (product.variant === 'decreasing_cover_term' && profile.derived.totalLiabilities <= 0) bad.push('You have no outstanding loan to protect.');
    if (bad.length) { ineligible.push({ product_id: product.product_id, product_name: product.product_name, reasons: bad }); continue; }
    const cap = coverCapacity(profile, product);
    const target = product.variant === 'decreasing_cover_term' ? Math.min(gap, profile.derived.totalLiabilities) : gap;
    const { best, cands, fails } = bestNonLinked(product, ctx, { targetSa: target, budget: budgetTotal, capacity: cap, termTarget: targetTerm(product, profile, A) });
    if (!best) { ineligible.push({ product_id: product.product_id, product_name: product.product_name, reasons: fails.length ? [...new Set(fails)] : ['No valid combination found.'] }); continue; }
    best.alternatives = cands.map(c => ({ payment_option: c.option, policy_term_years: c.term, sum_assured: c.sa, monthly_premium: c.q.monthly_equivalent }));
    const card = buildCard(product, ctx, 'protection', best, { target, budget: budgetTotal, extra: {}, protectionFocus: true });
    if (cap.rule) card.cover_rule = cap.rule;
    cards.push(card);
  }
  primary = cards.filter(c => c.role === 'protection').sort((a, b) => b.score - a.score)[0] ?? null;

  // ---- Tier 2: goals / savings, using the budget left after the best protection plan ----
  const leftover = Math.max(0, budgetTotal - (primary?.monthly_premium ?? 0));
  const planned = primary ? { total: primary.sum_assured, nonTerm: 0 } : { total: 0, nonTerm: 0 };
  for (const product of products.filter(x => !isTerm(x))) {
    const bad = basicEligibility(profile, product);
    if (product.variant === 'child_endowment_with_premium_waiver') {
      const r = product.extra_rules ?? {};
      if (!profile.derived.childAges.some(a => a >= r.child_age_min && a <= r.child_age_max)) bad.push(`Needs a child aged ${r.child_age_min}-${r.child_age_max}.`);
    }
    if (leftover <= 0) bad.push(primary ? 'Your budget is fully used by the protection plan.' : 'Monthly budget is 0.');
    if (bad.length) { ineligible.push({ product_id: product.product_id, product_name: product.product_name, reasons: bad }); continue; }
    const cap = coverCapacity(profile, product, planned);
    let pick, fails = [];
    const childGoals = savingsGoals.filter(g => g.goal_type.startsWith('child'));
    const childPlan = product.variant === 'child_endowment_with_premium_waiver';
    const target = childPlan ? (childGoals.reduce((s, g) => s + g.today_amount, 0) || goalTotal || product.min_sum_assured_inr)
      : (goalTotal || Math.max(gap, product.min_sum_assured_inr));
    const horizon = childPlan ? Math.min(...(childGoals.map(g => g.target_year - profile.derived.asOfYear).filter(y => y >= 10).concat([25]))) : goalHorizon;
    const termT = targetTerm(product, profile, A, horizon);
    if (isUlip(product)) { const r = bestUlip(product, ctx, { budget: leftover, capacity: cap, termTarget: termT }); pick = r.best; if (r.fail) fails.push(r.fail); }
    else { const r = bestNonLinked(product, ctx, { targetSa: target, budget: leftover, capacity: cap, termTarget: termT }); pick = r.best; fails = r.fails;
      if (pick) pick.alternatives = r.cands.map(c => ({ payment_option: c.option, policy_term_years: c.term, sum_assured: c.sa, monthly_premium: c.q.monthly_equivalent })); }
    if (!pick) { ineligible.push({ product_id: product.product_id, product_name: product.product_name, reasons: [...new Set(fails)].length ? [...new Set(fails)] : ['No valid combination found.'] }); continue; }
    const card = buildCard(product, ctx, 'savings_goal', pick, { target: isUlip(product) ? 0 : target, budget: leftover, extra: { goalCount: savingsGoals.length }, protectionFocus: false });
    card.cover_rule = cap.rule;
    cards.push(card);
  }

  cards.sort((a, b) => b.score - a.score);
  cards.forEach((c, i) => { c.rank = i + 1; });
  const limit = opts.limit ?? 5;
  const byType = {};
  for (const c of cards) byType[c.product_type] ??= c;
  const secondary = cards.filter(c => c.role === 'savings_goal')[0] ?? null;
  const fallback = cards.length ? null : minimumPremiumFallback(ctx);
  const closure = gapClosure(ctx, primary);
  return {
    target_cover: gap, monthly_budget: budgetTotal, mode: ctx.mode,
    shortlist: cards.slice(0, limit), all_eligible: cards, by_type: byType, ineligible,
    recommended_basket: { protection: primary, goal_or_savings: secondary && leftover > 0 ? secondary : null, budget_used_monthly: round2((primary?.monthly_premium ?? 0) + (secondary?.monthly_premium ?? 0)) },
    gap_closure: closure,
    budget_fallback: fallback,
    message: cards.length
      ? null
      : fallback?.reason ?? 'No eligible product is available for this profile under the current cover and rate-table rules.',
  };
}
