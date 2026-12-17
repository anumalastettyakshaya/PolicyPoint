import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateHLV } from '../../src/engine/hlvCalculator.js';
import { makeProfile } from '../helpers.js';

test('HLV equals the closed-form annuity value (no growth)', () => {
  const p = makeProfile(); // income 10L, age 30, retire 60 => 30 yrs, 30% self share, 7% discount
  const r = 0.07, n = 30, expected = 700000 * (1 - Math.pow(1 + r, -n)) / r;
  assert.ok(Math.abs(calculateHLV(p).human_life_value - expected) <= 1);
});
test('HLV equals the growing-annuity closed form when income grows', () => {
  const p = makeProfile({ expected_income_growth_pct: 6 });
  const g = 0.06, r = 0.07, n = 30, c1 = 700000;
  const expected = (c1 / (1 + r)) * (1 - Math.pow((1 + g) / (1 + r), n)) / (1 - (1 + g) / (1 + r));
  assert.ok(Math.abs(calculateHLV(p).human_life_value - expected) <= 2);
});
test('HLV is 0 at or past retirement age', () => {
  assert.equal(calculateHLV(makeProfile({ age: 60 })).human_life_value, 0);
});
test('HLV uses homemaker service value when income is 0 (no self-spending deduction)', () => {
  const p = makeProfile({ annual_income_inr: 0, employment_type: 'homemaker', age: 59 });
  const r = calculateHLV(p);
  assert.equal(r.inputs.working_years, 1);
  assert.equal(r.human_life_value, Math.round(300000 / 1.07));
});
test('assumption overrides change the result and are reported', () => {
  const p = makeProfile();
  const a = calculateHLV(p), b = calculateHLV(p, { retirement_age: 55 });
  assert.ok(b.human_life_value < a.human_life_value);
  assert.equal(b.assumptions.retirement_age, 55);
});
