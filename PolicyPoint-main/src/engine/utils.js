// Small numeric helpers shared by every engine module.

/** Round to the nearest rupee, halves round UP. Safe against float noise (10440 * 0.0875 = 913.4999999...). */
export function roundHalfUp(x) {
  return Math.floor(Number(Number(x).toFixed(6)) + 0.5);
}
export const round2 = x => Math.round((Number(x) + Number.EPSILON) * 100) / 100;
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const floorToStep = (x, step) => Math.floor(Number((x / step).toFixed(9))) * step;
export const ceilToStep = (x, step) => Math.ceil(Number((x / step).toFixed(9))) * step;
export const sum = arr => arr.reduce((s, x) => s + x, 0);
export const pct = x => x / 100;

/** Present value of one amount received `years` from now. */
export function presentValue(amount, discountPct, years) {
  return amount / Math.pow(1 + discountPct / 100, years);
}
/** Value of `amount` after `years` of growth at `ratePct`. */
export function futureValue(amount, ratePct, years) {
  return amount * Math.pow(1 + ratePct / 100, years);
}
/** Allowed policy terms from products.allowed_policy_terms ("10-40", "10;15;20", "to_age_99"). */
export function parseAllowedTerms(rule, entryAge) {
  if (!rule) return [];
  if (rule.startsWith('to_age_')) return [Number(rule.slice(7)) - entryAge];
  if (rule.includes(';')) return rule.split(';').map(Number);
  if (rule.includes('-')) {
    const [a, b] = rule.split('-').map(Number);
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  }
  return [Number(rule)];
}
export const nearest = (list, target) =>
  list.length ? list.reduce((b, x) => (Math.abs(x - target) < Math.abs(b - target) ? x : b)) : null;
export const fmtInr = x => '₹' + Math.round(x).toLocaleString('en-IN');
