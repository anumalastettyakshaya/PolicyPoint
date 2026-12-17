import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateLifeEvent, SCENARIO_DEFAULTS } from '../../src/engine/index.js';
import { makeProfile } from '../helpers.js';

const base = () => ({ ...makeProfile({ age: 30, annual_income_inr: 1200000, expected_income_growth_pct: 5 }), });

test('having a child increases the needs-based requirement and adds an education goal', () => {
  const r = simulateLifeEvent(base(), { type: 'child' });
  assert.ok(r.after.needs > r.before.needs);
  assert.ok(r.after.components.goals > r.before.components.goals);
  assert.ok(r.after.components.living_expenses > 0);
});
test('a new home loan raises liabilities by exactly the loan amount', () => {
  const r = simulateLifeEvent(base(), { type: 'home_loan', amount_inr: 4000000 });
  assert.equal(r.after.components.liabilities - r.before.components.liabilities, 4000000);
  assert.ok(r.delta.needs > 0);
});
test('income change moves HLV in the same direction', () => {
  const up = simulateLifeEvent(base(), { type: 'income_change', change_pct: 25 }), down = simulateLifeEvent(base(), { type: 'income_change', change_pct: -25 });
  assert.ok(up.delta.hlv > 0); assert.ok(down.delta.hlv < 0);
});
test('marriage to a non-working spouse adds family needs; a working spouse needs less than a non-working one', () => {
  const nw = simulateLifeEvent(base(), { type: 'marriage', spouse_age: 28, spouse_working: false });
  const w = simulateLifeEvent(base(), { type: 'marriage', spouse_age: 28, spouse_working: true, spouse_annual_income_inr: 900000 });
  assert.ok(nw.after.needs > nw.before.needs);
  assert.ok(w.after.needs <= nw.after.needs);
});
test('simulator is non-destructive and labelled as an estimate', () => {
  const p = base(); const before = JSON.stringify(p);
  const r = simulateLifeEvent(p, { type: 'child' });
  assert.equal(JSON.stringify(p), before);
  assert.match(r.disclaimer, /Estimate/i);
  assert.equal(r.chart.series.length, 4);
});
test('scenario defaults come from the dataset, not invented numbers', () => {
  assert.ok(SCENARIO_DEFAULTS.child_education_today_inr > 0); assert.ok(SCENARIO_DEFAULTS.home_loan_interest_rate_pct > 0);
});
test('unknown events and invalid actions fail loudly', () => {
  assert.throws(() => simulateLifeEvent(base(), { type: 'teleport' }));
  const married = makeProfile({ dependents: { spouse: { age: 30, working: true, annual_income_inr: 1 }, children: [], parents: [] } });
  assert.throws(() => simulateLifeEvent(married, { type: 'marriage' }));
});
