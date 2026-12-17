// Protection Gap = Required cover - Existing LIFE cover (floored at 0 for "additional cover required").
// Health, vehicle and home insurance are never life cover and are not inputs here.
import { resolveAssumptions } from './profile.js';
import { ceilToStep } from './utils.js';

/**
 * Combine HLV and Needs into one required cover figure.
 * Default 'needs': the Needs approach says what the family would actually need; HLV is the economic value of the income and is
 * used as a cross-check (flagged when Needs exceeds it). Other bases: 'hlv', 'max' (higher of the two), 'average'.
 */
export function combineRequired(hlv, needs, basis = 'needs') {
  switch (basis) {
    case 'hlv': return hlv;
    case 'max': return Math.max(hlv, needs);
    case 'average': return Math.round((hlv + needs) / 2);
    default: return needs;
  }
}
const BASIS_TEXT = { needs: 'Needs approach (HLV shown as a cross-check)', hlv: 'Human Life Value', max: 'higher of HLV and Needs', average: 'average of HLV and Needs' };

export function calculateProtectionGap(profile, hlvValue, needsValue, overrides = {}, opts = {}) {
  const A = resolveAssumptions(overrides);
  const basis = opts.basis ?? 'needs';
  const raw = combineRequired(hlvValue, needsValue, basis);
  const step = A.cover_rounding_inr;
  const required = opts.roundCover === false || raw === 0 ? raw : ceilToStep(raw, step);
  const indiv = profile.derived.existingIndividual;
  const employer = profile.derived.existingEmployer;
  const employerCounted = A.count_employer_group_cover ? employer : 0;
  const existing = indiv + employerCounted;
  const diff = required - existing;
  return {
    required_cover: required, required_cover_unrounded: raw, required_basis: basis,
    existing_individual_cover: indiv, existing_employer_group_cover: employer, employer_cover_counted: employerCounted,
    existing_cover_total: existing,
    protection_gap: diff, additional_cover_required: Math.max(0, diff), over_insured_by: Math.max(0, -diff),
    status: diff > 0 ? 'gap' : 'adequate',
    hlv_cross_check: { hlv: hlvValue, needs: needsValue, needs_exceeds_hlv: needsValue > hlvValue && hlvValue >= 0 },
    explanation: [
      `Required cover (${BASIS_TEXT[basis] ?? basis}) = ${required.toLocaleString('en-IN')}.`,
      ...(needsValue > hlvValue ? ['Note: the family-needs figure is above the economic value of your income (HLV); insurers may limit the cover they will issue.'] : []),
      `Existing life cover counted = ${existing.toLocaleString('en-IN')}` + (A.count_employer_group_cover ? ' (employer group cover included; it may end if you leave the job).' : ' (employer group cover excluded).'),
      diff > 0 ? `Additional cover required = ${diff.toLocaleString('en-IN')}.` : 'Existing cover is at or above the requirement: additional cover required = 0.',
      'Health, vehicle and home insurance are not life cover and are ignored.',
    ],
  };
}
