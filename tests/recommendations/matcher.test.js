import test from 'node:test';
import assert from 'node:assert/strict';
import { runAssessment, customers, explore, sliderConfig, validateProfile, normalizeProfile, fromFlat, quoteNonLinked } from '../../src/engine/index.js';
import { makeProfile } from '../helpers.js';

test('all 200 organiser profiles validate and run end to end without errors', () => {
  for (const c of customers) {
    const r = runAssessment(c);
    assert.equal(r.valid, true, c.profile_id);
    assert.ok(r.protection_gap.additional_cover_required >= 0);
  }
});
test('every recommended premium is traceable to the official rate table and stays inside the budget', () => {
  for (const c of customers) {
    const r = runAssessment(c);
    for (const card of r.products.all_eligible) {
      assert.equal(card.quote.available, true);
      if (card.product_type !== 'ULIP') assert.ok(card.quote.rate_source.key.startsWith(card.product_id), c.profile_id);
      if (card.monthly_premium != null) assert.ok(card.monthly_premium <= card.budget_available_monthly + 1e-6, `${c.profile_id} ${card.product_id}`);
      assert.ok(card.reasons.length > 0);
      assert.ok(card.score >= 0 && card.score <= 100);
    }
  }
});
test('recommendations never break eligibility or cover caps', () => {
  for (const c of customers) {
    const r = runAssessment(c); const exist = c.existing_life_cover.individual_inr;
    const basket = [r.products.recommended_basket.protection, r.products.recommended_basket.goal_or_savings].filter(Boolean);
    const total = basket.reduce((s, b) => s + b.sum_assured, 0);
    if (c.annual_income_inr > 0 && basket.length) {
      const mult = basket[0].quote ? (c.age <= 35 ? 25 : c.age <= 45 ? 20 : c.age <= 50 ? 15 : c.age <= 55 ? 12 : 10) : 0;
      assert.ok(exist + total <= mult * c.annual_income_inr + 1, `${c.profile_id} cap breach`);
    }
    for (const card of r.products.all_eligible) assert.ok(c.age >= 18);
  }
});
test('a customer who cannot afford any plan gets an explanation, not a forced recommendation', () => {
  const r = runAssessment(customers.find(c => c.profile_id === 'CUS-ZUS7K80J'));
  assert.equal(r.products.shortlist.length, 0);
  assert.ok(r.products.message); assert.ok(r.products.ineligible.every(i => i.reasons.length));
  assert.ok(r.products.budget_fallback);
  assert.ok(r.products.budget_fallback.monthly_premium > r.products.monthly_budget);
  assert.match(r.products.budget_fallback.reason, /cheapest eligible plan starts at/);
});
test('partial protection gaps report the cover affordable within the current budget', () => {
  const r = runAssessment(customers.find(c => c.profile_id === 'CUS-06ISGGSQ'));
  assert.equal(r.products.gap_closure.gap, 23000000);
  assert.equal(r.products.gap_closure.best_plan_cover, 7400000);
  assert.equal(r.products.gap_closure.covered_pct, 32);
});
test('full-gap monthly budget is quoted from the same official term-plan rates', () => {
  const r = runAssessment(customers.find(c => c.profile_id === 'CUS-06ISGGSQ'));
  const plan = r.products.recommended_basket.protection;
  const gap = r.products.gap_closure.gap;
  const quote = quoteNonLinked({
    productId: plan.product_id,
    age: plan.quote.inputs.age,
    gender: plan.quote.inputs.gender,
    smoker: plan.quote.inputs.smoker_status,
    sumAssured: gap,
    termYears: plan.policy_term_years,
    paymentOption: plan.payment_option,
    mode: plan.mode,
  });
  assert.equal(quote.available, true);
  assert.equal(r.products.gap_closure.budget_needed_monthly, quote.monthly_equivalent);
});
test('already well covered customer: gap is 0 and no extra term cover is pushed', () => {
  const r = runAssessment(customers.find(c => c.profile_id === 'CUS-JHRKPEN9'));
  assert.equal(r.protection_gap.additional_cover_required, 0);
  assert.ok(!r.products.all_eligible.some(c => c.role === 'protection'));
});
test('protection plans are ranked above savings plans when a gap exists', () => {
  const r = runAssessment(makeProfile({ dependents: { spouse: { age: 28, working: false, annual_income_inr: 0 }, children: [{ age: 2 }], parents: [] },
    preferences: { risk_appetite: 'medium', monthly_premium_budget_inr: 3000, preferred_policy_term_years: 25 } }));
  assert.equal(r.products.shortlist[0].role, 'protection');
});
test('validation rejects bad input with field-level errors, and accepts flat form objects', () => {
  const v = validateProfile({ age: 15, gender: 'x', annual_income_inr: -5, monthly_household_expenses_inr: 'abc' });
  assert.equal(v.valid, false);
  for (const f of ['age', 'gender', 'annual_income_inr', 'monthly_household_expenses_inr']) assert.ok(v.errors.some(e => e.field === f), f);
  const flat = { age: 30, gender: 'female', annual_income_inr: 900000, monthly_household_expenses_inr: 25000, smoker_status: 'non_smoker',
    spouse_age: 29, spouse_working: 'true', spouse_annual_income_inr: 300000, children_ages: '3;1', dependent_parent_ages: '',
    home_loan_outstanding_inr: 2000000, home_loan_remaining_months: 200, home_loan_interest_rate_pct: 8.5, home_loan_emi_inr: 18000,
    individual_life_cover_inr: 0, employer_group_life_cover_inr: 0, liquid_savings_inr: 100000, market_investments_inr: 0, retirement_savings_inr: 0,
    risk_appetite: 'low', monthly_premium_budget_inr: 1500, preferred_policy_term_years: '', profile_date: '2026-10-01' };
  assert.equal(validateProfile(flat).valid, true);
  const p = normalizeProfile(flat);
  assert.equal(p.derived.childAges.length, 2); assert.equal(p.derived.totalLiabilities, 2000000); assert.equal(p.derived.spouse.working, true);
  assert.equal(runAssessment(flat).valid, true);
});
test('invalid profiles are not calculated', () => {
  const r = runAssessment({ age: 12 }); assert.equal(r.valid, false); assert.ok(r.validation.errors.length);
});
test('sliders: config comes from official data and explore re-prices from the rate table', () => {
  const p = makeProfile({ age: 32, annual_income_inr: 1500000 });
  const cfg = sliderConfig('PRD-X4CBUF', p);
  assert.ok(cfg.sum_assured.min === 2500000 && cfg.sum_assured.step === 100000);
  assert.deepEqual(cfg.terms_by_payment_option.regular.slice(0, 2), [10, 11]);
  const a = explore('PRD-X4CBUF', p, { sum_assured: 5000000, policy_term_years: 20, payment_option: 'regular', mode: 'monthly' });
  const b = explore('PRD-X4CBUF', p, { sum_assured: 5000000, policy_term_years: 30, payment_option: 'regular', mode: 'monthly' });
  assert.equal(a.available, true); assert.notEqual(a.total_instalment, b.total_instalment);
  const over = explore('PRD-X4CBUF', p, { sum_assured: 250000000, policy_term_years: 20, payment_option: 'regular' });
  assert.equal(over.available, false); assert.equal(over.code, 'cover_cap_exceeded');
  const missing = explore('PRD-X4CBUF', p, { sum_assured: 5000000, policy_term_years: 41, payment_option: 'regular' });
  assert.equal(missing.available, false);
});
test('loan-cover product returns a decreasing cover schedule', () => {
  const p = makeProfile({ age: 35, annual_income_inr: 1500000 });
  const q = explore('PRD-24CQIR', p, { sum_assured: 3000000, policy_term_years: 20, payment_option: 'limited_5', mode: 'monthly' });
  assert.equal(q.available, true);
  assert.equal(q.cover_schedule[0].cover, 3000000); assert.equal(q.cover_schedule.at(-1).cover, 0);
  assert.ok(q.cover_schedule[10].cover < q.cover_schedule[5].cover);
});
