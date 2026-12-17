import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateNeeds } from '../../src/engine/needsCalculator.js';
import { makeProfile } from '../helpers.js';

const comp = (r, k) => r.components.find(c => c.key === k).amount;

test('single person with a loan: loans + final expenses - assets, no family components', () => {
  const p = makeProfile({ liabilities: [{ loan_type: 'personal', outstanding_principal_inr: 1000000, remaining_tenure_months: 60, interest_rate_pct: 11, emi_inr: 21000 }],
    savings_and_investments: { liquid_savings_inr: 100000, market_investments_inr: 200000, retirement_savings_inr: 900000 } });
  const r = calculateNeeds(p);
  assert.equal(comp(r, 'liabilities'), 1000000);
  assert.equal(comp(r, 'living_expenses'), 0);
  assert.equal(comp(r, 'emergency_fund'), 0);
  assert.equal(r.gross_needs, 1000000 + 150000);
  assert.equal(r.usable_assets, 300000);                // retirement savings excluded by default
  assert.equal(r.net_needs, 850000);
});
test('retirement savings count only when the assumption is switched on', () => {
  const p = makeProfile({ savings_and_investments: { liquid_savings_inr: 0, market_investments_inr: 0, retirement_savings_inr: 100000 } });
  assert.equal(calculateNeeds(p).usable_assets, 0);
  assert.equal(calculateNeeds(p, { count_retirement_savings_as_available_assets: true }).usable_assets, 100000);
});
test('net needs never goes below zero', () => {
  const p = makeProfile({ savings_and_investments: { liquid_savings_inr: 9e9, market_investments_inr: 0, retirement_savings_inr: 0 } });
  assert.equal(calculateNeeds(p).net_needs, 0);
});
test('dependants add living expenses (with spouse income offset) and an emergency fund', () => {
  const p = makeProfile({ age: 35, dependents: { spouse: { age: 33, working: true, annual_income_inr: 200000 }, children: [{ age: 5 }], parents: [] } });
  const r = calculateNeeds(p);
  assert.equal(comp(r, 'emergency_fund'), 30000 * 6);
  const net = 30000 * 12 * 0.75 - 200000;                 // 70,000 / yr
  let pv = 0; for (let k = 1; k <= r.support_years; k++) pv += net * Math.pow(1.055, k - 1) / Math.pow(1.07, k);
  assert.equal(r.support_years, 25);                       // max(60-35, 25-5)
  assert.ok(Math.abs(comp(r, 'living_expenses') - pv) <= 1);
});
test('child education goal inflates at education rate then discounts to today', () => {
  const p = makeProfile({ goals: [{ goal_id: 'G1', goal_type: 'child_education', beneficiary: 'child_1', target_amount_today_inr: 1000000, target_year: 2036, priority: 'high' }] });
  const g = calculateNeeds(p).goals[0], fv = 1000000 * Math.pow(1.08, 10);
  assert.equal(g.future_cost, Math.round(fv));
  assert.equal(g.present_value, Math.round(fv / Math.pow(1.07, 10)));
});
test('retirement goals are excluded by default, with the reason shown, and included on request', () => {
  const p = makeProfile({ goals: [{ goal_id: 'R', goal_type: 'retirement', beneficiary: 'self', target_amount_today_inr: 5000000, target_year: 2050, priority: 'high' }] });
  const a = calculateNeeds(p); assert.equal(a.goals[0].counted, false); assert.ok(a.goals[0].reason_excluded);
  assert.equal(comp(a, 'goals'), 0);
  assert.ok(comp(calculateNeeds(p, {}, { includeRetirementGoals: true }), 'goals') > 0);
});
test('existing life cover is NOT deducted in the needs step (no double counting)', () => {
  const a = calculateNeeds(makeProfile()), b = calculateNeeds(makeProfile({ existing_life_cover: { employer_group_inr: 5e6, individual_inr: 5e6 } }));
  assert.equal(a.net_needs, b.net_needs);
});
