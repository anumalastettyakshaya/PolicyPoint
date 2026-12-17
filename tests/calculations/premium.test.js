import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteNonLinked, bandFactor, maxAffordableSum } from '../../src/engine/premiumEstimator.js';
import { quoteUlip } from '../../src/engine/ulipEstimator.js';
import { roundHalfUp } from '../../src/engine/utils.js';
import { getProduct, lookupRate } from '../../src/engine/data.js';

const base = { productId: 'PRD-X4CBUF', age: 30, gender: 'male', smoker: 'non_smoker', sumAssured: 10000000, termYears: 30, paymentOption: 'regular', mode: 'monthly' };

test("organiser's README worked example: 1,045 per month", () => {
  const q = quoteNonLinked({ ...base, riders: [{ rider_id: 'RDR-LUR23D', sum_assured: 5000000 }] });
  assert.equal(q.rate_per_1000_sa, 1.044);
  assert.equal(q.base_annual_premium, 10440);
  assert.equal(q.base_instalment, 914);                 // 10440 * 0.0875 = 913.5 -> rounds UP
  assert.equal(q.riders[0].annual_premium, 1500);
  assert.equal(q.riders[0].instalment, 131);
  assert.equal(q.total_instalment, 1045);
});
test('half-up rounding survives floating-point noise', () => {
  assert.equal(roundHalfUp(10440 * 0.0875), 914);
  assert.equal(roundHalfUp(0.5), 1); assert.equal(roundHalfUp(2.4999), 2);
});
test('unavailable combination is reported, never estimated', () => {
  const q = quoteNonLinked({ ...base, termYears: 45 });
  assert.equal(q.available, false); assert.equal(q.code, 'rate_not_available');   // 45 yrs is outside the 10-40 term table
  const q2 = quoteNonLinked({ ...base, age: 30, termYears: 41 });
  assert.equal(q2.available, false);
  assert.equal(lookupRate('PRD-X4CBUF', 'regular', 30, 41, 'male', 'non_smoker'), null);
});
test('smoker pays more than non-smoker; female pays less than male (official rates)', () => {
  const ns = quoteNonLinked(base).base_annual_premium;
  assert.ok(quoteNonLinked({ ...base, smoker: 'smoker' }).base_annual_premium > ns);
  assert.ok(quoteNonLinked({ ...base, gender: 'female' }).base_annual_premium < ns);
});
test('sum-assured band factor is applied', () => {
  const p = getProduct('PRD-X4CBUF');
  assert.equal(bandFactor(p, 2500000), 1.1); assert.equal(bandFactor(p, 5000000), 1.05); assert.equal(bandFactor(p, 10000000), 1);
});
test('sum assured must respect product min/max/step', () => {
  assert.equal(quoteNonLinked({ ...base, sumAssured: 1000000 }).code, 'sum_assured_out_of_range');
  assert.equal(quoteNonLinked({ ...base, sumAssured: 10050000 }).code, 'sum_assured_step');
});
test('single pay: no modal factor, riders refused', () => {
  const q = quoteNonLinked({ ...base, paymentOption: 'single', termYears: 20, riders: [{ rider_id: 'RDR-LUR23D', sum_assured: 1000000 }] });
  assert.equal(q.available, true); assert.equal(q.instalments_per_year, 0);
  assert.equal(q.total_instalment, q.single_premium); assert.equal(q.rejected_riders.length, 1);
});
test('rider limits: rider SA above base SA is rejected; 30% premium cap enforced', () => {
  const tooBig = quoteNonLinked({ ...base, riders: [{ rider_id: 'RDR-LUR23D', sum_assured: 20000000 }] });
  assert.equal(tooBig.riders.length, 0); assert.equal(tooBig.rejected_riders.length, 1);
  const capped = quoteNonLinked({ ...base, riders: [{ rider_id: 'RDR-LUR23D', sum_assured: 10000000 }, { rider_id: 'RDR-I0Q2E6', sum_assured: 10000000 }] });
  const other = capped.riders.reduce((s, r) => s + r.annual_premium, 0);
  assert.ok(other <= capped.base_annual_premium * 0.3 + 0.01);
});
test('smoker multiplier applies to riders', () => {
  const rider = { rider_id: 'RDR-GRH8AS', sum_assured: 2000000 };
  const ns = quoteNonLinked({ ...base, riders: [rider] }).riders[0].annual_premium;
  const sm = quoteNonLinked({ ...base, smoker: 'smoker', riders: [rider] }).riders[0].annual_premium;
  assert.ok(sm > ns);
});
test('modes: monthly costs more in total than annual (official modal factors)', () => {
  const a = quoteNonLinked({ ...base, mode: 'annual' }), m = quoteNonLinked({ ...base, mode: 'monthly' });
  assert.ok(m.total_instalment * 12 > a.total_instalment);
});
test('maxAffordableSum never exceeds the budget and respects the cap', () => {
  const args = { productId: 'PRD-X4CBUF', age: 32, gender: 'male', smoker: 'non_smoker', termYears: 25, paymentOption: 'regular', mode: 'monthly' };
  const sa = maxAffordableSum({ ...args, budgetMonthly: 1900, capSa: 500000000 });
  const q = quoteNonLinked({ ...args, sumAssured: sa });
  assert.ok(q.monthly_equivalent <= 1900);
  const next = quoteNonLinked({ ...args, sumAssured: sa + 100000 });
  assert.ok(!next.available || next.monthly_equivalent > 1900);
  assert.equal(maxAffordableSum({ ...args, budgetMonthly: 1e9, capSa: 7000000 }), 7000000);
});
test('ULIP: SA = premium x allowed multiple; invalid multiple/premium rejected; projections labelled non-guaranteed', () => {
  const a = { productId: 'PRD-UPERQ6', age: 32, gender: 'male', smoker: 'non_smoker', annualPremium: 60000, termYears: 15, paymentOption: 'regular', mode: 'monthly' };
  const q = quoteUlip({ ...a, saMultiple: 10 });
  assert.equal(q.sum_assured, 600000); assert.equal(q.total_instalment, 5000);
  assert.equal(quoteUlip({ ...a, saMultiple: 7 }).code, 'multiple_not_allowed');
  assert.equal(quoteUlip({ ...a, annualPremium: 1000 }).code, 'premium_out_of_range');
  assert.equal(q.projections.length, 2);
  assert.ok(q.projections[1].maturity_value > q.projections[0].maturity_value);
  assert.ok(q.notes.some(n => /not guaranteed/i.test(n)));
});
