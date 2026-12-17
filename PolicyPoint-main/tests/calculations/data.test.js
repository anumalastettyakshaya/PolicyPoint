import test from 'node:test';
import assert from 'node:assert/strict';
import { products, riders, customers, ulipFunds } from '../../src/engine/data.js';
import premiumRates from '../../src/data/premiumRates.json' with { type: 'json' };

test('dataset counts match the organiser README', () => {
  assert.equal(products.length, 14); assert.equal(riders.length, 5); assert.equal(ulipFunds.length, 4);
  assert.equal(customers.length, 200);
  assert.equal(customers.reduce((s, c) => s + c.goals.length, 0), 371);
  let rows = 0;
  for (const p of Object.values(premiumRates)) for (const o of Object.values(p)) for (const a of Object.values(o)) for (const g of Object.values(a)) for (const s of Object.values(g)) rows += Object.keys(s).length;
  assert.equal(rows, 39588);
});
test('original product IDs are preserved and every non-ULIP product has rates', () => {
  assert.ok(products.some(p => p.product_id === 'PRD-X4CBUF' && p.product_name === 'Saffron Kesaro Term'));
  for (const p of products.filter(p => p.product_type !== 'ULIP')) assert.ok(premiumRates[p.product_id], p.product_id);
});
