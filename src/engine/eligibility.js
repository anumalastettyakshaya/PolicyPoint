// Product eligibility + financial-underwriting cover caps (README 6.3).
import { sum } from './utils.js';

export const isTerm = p => p.product_type === 'Term Life';

export function incomeMultiple(product, age) {
  return product.income_multiple_limits.find(l => age >= l.min_age && age <= l.max_age)?.max_multiple_of_annual_income ?? null;
}

/** Hard eligibility rules that do not depend on the chosen cover. Returns a list of reasons (empty = eligible). */
export function basicEligibility(profile, product) {
  const reasons = [];
  const age = profile.age, income = profile.annual_income_inr, sp = profile.derived.spouse;
  if (age < product.min_entry_age || age > product.max_entry_age) reasons.push(`Entry age must be ${product.min_entry_age}-${product.max_entry_age} (you are ${age}).`);
  if (profile.residency_status === 'nri' && !product.nri_eligible) reasons.push('Not available to NRIs.');
  if (income > 0) {
    if (income < product.min_annual_income_inr) reasons.push(`Minimum annual income is ₹${product.min_annual_income_inr.toLocaleString('en-IN')}.`);
  } else if (!product.non_earning_applicant_allowed) {
    reasons.push('Applicants with no income are not accepted for this product.');
  } else if (!(sp?.working && sp.annual_income_inr > 0)) {
    reasons.push('A non-earning applicant needs a working spouse with income.');
  }
  return reasons;
}

/**
 * Cover headroom for NEW sum assured on this product, given what is already held and what is already planned
 * in the same basket: planned = {total, nonTerm}.
 */
export function coverCapacity(profile, product, planned = { total: 0, nonTerm: 0 }) {
  const existing = profile.derived.existingIndividual; // employer group cover is not counted for caps
  const income = profile.annual_income_inr, age = profile.age;
  let totalCap, nonTermRoom = Infinity, rule;
  if (income > 0) {
    const mult = incomeMultiple(product, age);
    totalCap = (mult ?? 0) * income;
    rule = `Total individual cover (existing + new) is capped at ${mult}x annual income for age ${age}.`;
    if (!isTerm(product)) {
      nonTermRoom = product.max_new_non_term_sa_multiple_of_income * income - planned.nonTerm;
      rule += ` New non-term cover is capped at ${product.max_new_non_term_sa_multiple_of_income}x income.`;
    }
  } else {
    totalCap = product.non_earning_max_cover_inr ?? 0;
    const sp = profile.derived.spouse?.annual_income_inr ?? 0;
    if (product.non_earning_max_multiple_of_spouse_income != null) totalCap = Math.min(totalCap, product.non_earning_max_multiple_of_spouse_income * sp);
    rule = 'Non-earning applicant: total individual cover is capped by the product limit and a multiple of spouse income.';
  }
  const room = Math.max(0, Math.min(totalCap - existing - planned.total, nonTermRoom));
  return { max_new_cover: room, total_cap: totalCap, existing_individual_cover: existing, rule };
}

export const plannedFrom = items => ({
  total: sum(items.map(i => i.sa)), nonTerm: sum(items.filter(i => !isTerm(i.product)).map(i => i.sa)),
});
