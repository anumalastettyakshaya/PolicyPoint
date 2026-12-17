import test from 'node:test';
import assert from 'node:assert/strict';
import { handlers } from '../../server/routes/engineHandlers.js';
import { customers } from '../../src/engine/index.js';

const call = (fn, body) => { const out = { status: 200 }; const res = { status(s) { out.status = s; return res; }, json(b) { out.body = b; return res; } }; fn({ body }, res); return out; };
const profile = customers[0];
// The exact payload Member B's AssessmentForm sends
const form = { age: 32, gender: 'Male', smoker: false, annualIncome: 1200000, monthlyExpenses: 40000, dependantsCount: 2, existingLifeCover: 2000000,
  outstandingLoans: 2500000, usableSavings: 500000, desiredTenure: 25, affordableMonthlyPremium: 3000, paymentFrequency: 'Monthly',
  goals: [{ goalName: 'Child college fund', targetAmount: 2500000, targetYears: 12 }, { goalName: 'Retirement corpus', targetAmount: 9000000, targetYears: 28 }], saveConsent: false };

test("web payload: B's exact field names come back (calculation + recommendations)", () => {
  const r = call(handlers.evaluate, form); assert.equal(r.status, 200);
  const c = r.body.calculation;
  for (const k of ['hlvCover', 'needsCover', 'recommendedRequiredCover', 'existingLifeCover', 'protectionGap', 'needsBreakdown', 'assumptions']) assert.ok(k in c, k);
  assert.ok(c.needsBreakdown.every(x => 'label' in x && 'amount' in x)); assert.ok(c.needsBreakdown.some(x => x.type === 'deduction'));
  assert.ok(c.assumptions.every(x => 'key' in x && 'value' in x));
  assert.equal(c.existingLifeCover, 2000000);
  const rec = r.body.recommendations[0];
  for (const k of ['productId', 'productName', 'productType', 'matchReason', 'recommendedSumAssured', 'recommendedTenure', 'minSumAssured', 'maxSumAssured', 'minTenure', 'maxTenure', 'availableRiders']) assert.ok(k in rec, k);
  assert.equal(rec.productType, 'Term');
});
test('web payload: goal names are read, retirement goal excluded with a reason, nothing invented', () => {
  const g = call(handlers.evaluate, form).body.calculation.goals;
  assert.equal(g.find(x => x.goal_type === 'child_education').counted, true);
  assert.equal(g.find(x => x.goal_type === 'retirement').counted, false);
});
test('web payload: invalid answers return 422 with a readable message (shown by apiClient)', () => {
  const r = call(handlers.evaluate, { ...form, age: 15 }); assert.equal(r.status, 422); assert.match(r.body.message, /18/);
  assert.equal(call(handlers.evaluate, {}).status, 400);
});
test('web quote: priced with riders; unsupported tenure is HTTP 200 {available:false, reason}', () => {
  const ok = call(handlers.quote, { productId: 'PRD-X4CBUF', sumAssured: 5000000, tenure: 20, paymentFrequency: 'Monthly', riderIds: ['RDR-LUR23D'], age: 32, gender: 'Male', smoker: false, assessment: form });
  assert.equal(ok.status, 200); assert.equal(ok.body.available, true);
  assert.equal(ok.body.totalPremium, ok.body.basePremium + ok.body.riderPremium); assert.equal(ok.body.underwritingChecked, true);
  assert.equal(ok.body.riders[0].riderId, 'RDR-LUR23D');
  const no = call(handlers.quote, { productId: 'PRD-X4CBUF', sumAssured: 5000000, tenure: 45, paymentFrequency: 'Annual', age: 32, gender: 'Male', smoker: false });
  assert.equal(no.status, 200); assert.equal(no.body.available, false); assert.match(no.body.reason, /rate table/);
});
test('web quote: without an assessment only age/gender/smoker are needed; frequency changes the instalment', () => {
  const base = { productId: 'PRD-X4CBUF', sumAssured: 5000000, tenure: 20, age: 32, gender: 'Female', smoker: false };
  const a = call(handlers.quote, { ...base, paymentFrequency: 'Annual' }).body, m = call(handlers.quote, { ...base, paymentFrequency: 'Monthly' }).body;
  assert.equal(a.underwritingChecked, false); assert.ok(m.annualOutflow > a.annualOutflow);
  assert.equal(call(handlers.quote, { ...base, age: 0, paymentFrequency: 'Annual' }).body.available, false);
});
test('web quote: ULIP breakdown and whole-life fixed term', () => {
  const u = call(handlers.quote, { productId: 'PRD-UPERQ6', sumAssured: 1000000, tenure: 15, paymentFrequency: 'Monthly', age: 32, gender: 'Male', smoker: false }).body;
  assert.equal(u.available, true); assert.ok(u.ulipBreakdown.mortalityCharge > 0); assert.equal(u.ulipBreakdown.guaranteed, false); assert.equal(u.ulipBreakdown.fundName, 'Saffron Varnex Balanced Fund');
  const w = call(handlers.quote, { productId: 'PRD-BWKM04', sumAssured: 1000000, tenure: 20, paymentFrequency: 'Annual', age: 32, gender: 'Male', smoker: false }).body;
  assert.equal(w.available, true); assert.equal(w.tenure, 99 - 32);
});
test('web life events: each of the five UI events moves the right number', () => {
  const run = (eventType, eventDelta) => call(handlers.simulateEvent, { baseAssessment: form, eventType, eventDelta }).body;
  assert.ok(run('child', 0).afterGap > run('child', 0).beforeGap);
  assert.ok(run('home_loan', 3000000).afterGap > run('home_loan', 3000000).beforeGap);
  assert.ok(run('education_goal', 1500000).afterNeeds > run('education_goal', 1500000).beforeNeeds);
  assert.ok(run('income_increase', 300000).afterHlv > run('income_increase', 300000).beforeHlv);
  assert.ok(run('marriage', 0).afterGap > run('marriage', 0).beforeGap);
  assert.ok(Array.isArray(run('child', 0).afterRecommendations));
  assert.equal(call(handlers.simulateEvent, { baseAssessment: form, eventType: 'home_loan', eventDelta: 0 }).status, 400);
});
test('catalogue view-model: 14 products in the UI shape', () => {
  const r = call(handlers.catalogue); assert.equal(r.body.products.length, 14);
  assert.deepEqual([...new Set(r.body.products.map(p => p.productType))].sort(), ['Endowment', 'Term', 'ULIP', 'Whole Life']);
  for (const p of r.body.products) { assert.ok(p.productId && p.productName && p.summary && p.minEntryAge >= 18 && p.minSumAssured > 0); }
});
test('native payloads still work (rich profile, snake_case)', () => {
  const ok = call(handlers.evaluate, { profile }); assert.equal(ok.status, 200); assert.ok(ok.body.hlv.human_life_value >= 0);
  const q = call(handlers.quote, { product_id: 'PRD-X4CBUF', profile, selection: { sum_assured: 2500000, policy_term_years: 15, payment_option: 'regular', mode: 'monthly' } });
  assert.equal(q.body.available, true); assert.equal(q.body.sum_assured, 2500000);
  assert.equal(call(handlers.sliderConfig, { product_id: 'PRD-X4CBUF', profile }).status, 200);
  assert.equal(call(handlers.simulateEvent, { profile, event: { type: 'child' } }).status, 200);
  assert.equal(call(handlers.simulateEvent, { profile, event: { type: 'x' } }).status, 400);
});
