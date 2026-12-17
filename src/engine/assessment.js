// One call that powers Stages 1-3: validate -> HLV -> Needs -> Protection gap -> product matching.
import { normalizeProfile, validateProfile } from './profile.js';
import { calculateHLV } from './hlvCalculator.js';
import { calculateNeeds } from './needsCalculator.js';
import { calculateProtectionGap } from './protectionGap.js';
import { matchProducts } from './productMatcher.js';
import { resolveAssumptions } from './profile.js';

/** Calculations only (no product matching). Used by the simulator and by tests. */
export function calculateCover(rawOrNormalized, opts = {}) {
  const profile = rawOrNormalized.derived ? rawOrNormalized : normalizeProfile(rawOrNormalized, opts);
  const hlv = calculateHLV(profile, opts.assumptions);
  const needs = calculateNeeds(profile, opts.assumptions, { includeRetirementGoals: opts.includeRetirementGoals });
  const protection_gap = calculateProtectionGap(profile, hlv.human_life_value, needs.net_needs, opts.assumptions, { basis: opts.requiredBasis, roundCover: opts.roundCover });
  return { profile, hlv, needs, protection_gap };
}

export function runAssessment(raw, opts = {}) {
  const validation = validateProfile(raw, opts);
  if (!validation.valid) return { valid: false, validation };
  const calc = calculateCover(raw, opts);
  const { profile, hlv, needs, protection_gap: pg } = calc;
  const products = opts.skipProducts ? null : matchProducts(profile, calc, opts);
  return {
    valid: true, validation, profile_id: profile.profile_id, as_of_date: profile.profile_date,
    assumptions_used: resolveAssumptions(opts.assumptions),
    hlv, needs, protection_gap: pg, products,
    chart: {
      cover_comparison: [
        { key: 'hlv', label: 'Human Life Value', value: hlv.human_life_value },
        { key: 'needs', label: 'Needs Approach', value: needs.net_needs },
        { key: 'required', label: 'Required cover', value: pg.required_cover },
        { key: 'existing', label: 'Existing life cover', value: pg.existing_cover_total },
        { key: 'gap', label: 'Additional cover required', value: pg.additional_cover_required },
      ],
      needs_breakdown: [...needs.components.map(c => ({ key: c.key, label: c.label, value: c.amount, kind: 'need' })),
        { key: 'assets', label: 'Less: usable savings & investments', value: -needs.usable_assets, kind: 'offset' }],
      hlv_schedule: hlv.schedule.map(s => ({ age: s.age, contribution: s.contribution, present_value: s.present_value })),
    },
  };
}
