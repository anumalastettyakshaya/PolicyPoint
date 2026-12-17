import test from 'node:test';
import assert from 'node:assert/strict';
import { basicEligibility, coverCapacity, incomeMultiple } from '../../src/engine/eligibility.js';
import { getProduct } from '../../src/engine/data.js';
import { makeProfile } from '../helpers.js';

const term = getProduct('PRD-X4CBUF'), endow = getProduct('PRD-SD9E19');

test('age limits are enforced', () => {
  assert.deepEqual(basicEligibility(makeProfile({ age: 40 }), term), []);
  assert.equal(basicEligibility(makeProfile({ age: 66 }), term).length, 1);
  assert.equal(basicEligibility(makeProfile({ age: 17 }), term).length, 1);
});
test('NRIs are refused on non-NRI products', () => {
  const nri = makeProfile({ residency_status: 'nri' });
  const blocked = ['PRD-X4CBUF', 'PRD-SD9E19'].map(getProduct).filter(p => basicEligibility(nri, p).some(r => /NRI/.test(r)));
  assert.equal(blocked.length, ['PRD-X4CBUF', 'PRD-SD9E19'].map(getProduct).filter(p => !p.nri_eligible).length);
});
test('minimum income is enforced', () => {
  assert.ok(basicEligibility(makeProfile({ annual_income_inr: 100000 }), term).some(r => /income/i.test(r)));
});
test('non-earning applicant needs a working spouse', () => {
  const alone = makeProfile({ annual_income_inr: 0, employment_type: 'homemaker' });
  assert.ok(basicEligibility(alone, term).length > 0);
  const withSpouse = makeProfile({ annual_income_inr: 0, employment_type: 'homemaker', dependents: { spouse: { age: 32, working: true, annual_income_inr: 900000 }, children: [], parents: [] } });
  assert.deepEqual(basicEligibility(withSpouse, term), []);
});
test('income-multiple cap: total individual cover (existing + new) <= multiple x income; employer cover not counted', () => {
  const p = makeProfile({ age: 34, annual_income_inr: 1200000, existing_life_cover: { employer_group_inr: 9e7, individual_inr: 5000000 } });
  assert.equal(incomeMultiple(term, 34), 25);
  assert.equal(coverCapacity(p, term).max_new_cover, 25 * 1200000 - 5000000);   // README example: 2.5 crore
});
test('non-term cover is also capped at 10x income, and shares the basket with term cover already planned', () => {
  const p = makeProfile({ age: 34, annual_income_inr: 1200000, existing_life_cover: { employer_group_inr: 0, individual_inr: 5000000 } });
  assert.equal(coverCapacity(p, endow).max_new_cover, 10 * 1200000);              // README example: 1.2 crore
  assert.equal(coverCapacity(p, endow, { total: 24000000, nonTerm: 0 }).max_new_cover, 1000000); // only 1 lakh left overall
});
test('non-earner cover cap uses the product limit and spouse income multiple', () => {
  const p = makeProfile({ annual_income_inr: 0, employment_type: 'homemaker', dependents: { spouse: { age: 32, working: true, annual_income_inr: 500000 }, children: [], parents: [] } });
  const cap = coverCapacity(p, term).max_new_cover;
  assert.equal(cap, Math.min(term.non_earning_max_cover_inr, term.non_earning_max_multiple_of_spouse_income * 500000));
});
