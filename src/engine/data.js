// Single access point for the organiser dataset. Engine modules never read JSON directly.
import products from '../data/products.json' with { type: 'json' };
import riders from '../data/riders.json' with { type: 'json' };
import premiumRates from '../data/premiumRates.json' with { type: 'json' };
import ulipFunds from '../data/ulipFunds.json' with { type: 'json' };
import ulipMortality from '../data/ulipMortality.json' with { type: 'json' };
import customers from '../data/customers.json' with { type: 'json' };
import assumptionDefaults from '../data/assumptions.json' with { type: 'json' };

export { products, riders, ulipFunds, customers, assumptionDefaults };

const productById = new Map(products.map(p => [p.product_id, p]));
const riderById = new Map(riders.map(r => [r.rider_id, r]));

export const getProduct = id => productById.get(id) ?? null;
export const getRider = id => riderById.get(id) ?? null;
export const isUlip = p => p.product_type === 'ULIP';

/** Premium-paying years implied by a payment option. */
export function payingTerm(option, policyTerm) {
  if (option === 'regular') return policyTerm;
  if (option === 'single') return 1;
  return Number(option.split('_')[1]);
}

/**
 * Official rate per Rs 1,000 sum assured, or null when that combination is NOT in the supplied table.
 * A null result must be shown as "unavailable" - never estimate or interpolate.
 */
export function lookupRate(productId, option, entryAge, term, gender, smoker) {
  return premiumRates?.[productId]?.[option]?.[entryAge]?.[gender]?.[smoker]?.[term] ?? null;
}
export function rateKey(productId, option, entryAge, term, gender, smoker) {
  return [productId, option, entryAge, term, gender, smoker].join('|');
}
/** Policy terms that have an official rate for this exact customer + payment option. */
export function availableTerms(productId, option, entryAge, gender, smoker) {
  const node = premiumRates?.[productId]?.[option]?.[entryAge]?.[gender]?.[smoker];
  return node ? Object.keys(node).map(Number).sort((a, b) => a - b) : [];
}
export function availablePaymentOptions(productId) {
  return Object.keys(premiumRates?.[productId] ?? {});
}
export const mortalityRate = (age, gender, smoker) => ulipMortality?.[gender]?.[smoker]?.[age] ?? null;
