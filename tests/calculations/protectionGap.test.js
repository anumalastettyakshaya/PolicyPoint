import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateProtectionGap, combineRequired } from '../../src/engine/protectionGap.js';
import { makeProfile } from '../helpers.js';

test('gap = required - existing, required rounded up to the 5 lakh step', () => {
  const p = makeProfile({ existing_life_cover: { employer_group_inr: 0, individual_inr: 1000000 } });
  const g = calculateProtectionGap(p, 7200000, 6200000, {}, { basis: 'max' });
  assert.equal(g.required_cover, 7500000);
  assert.equal(g.additional_cover_required, 6500000);
  assert.equal(g.status, 'gap');
});
test('default basis is the Needs approach, with an HLV cross-check flag', () => {
  const p = makeProfile();
  const g = calculateProtectionGap(p, 4000000, 6200000);
  assert.equal(g.required_cover, 6500000);
  assert.equal(g.hlv_cross_check.needs_exceeds_hlv, true);
  assert.ok(g.explanation.some(l => /economic value/.test(l)));
  assert.equal(calculateProtectionGap(p, 9000000, 6200000).hlv_cross_check.needs_exceeds_hlv, false);
});
test('negative gap is floored to zero and reported as over-insured', () => {
  const p = makeProfile({ existing_life_cover: { employer_group_inr: 0, individual_inr: 20000000 } });
  const g = calculateProtectionGap(p, 5000000, 4000000);
  assert.equal(g.additional_cover_required, 0);
  assert.equal(g.over_insured_by, 16000000);
  assert.equal(g.status, 'adequate');
});
test('employer group cover is counted by default and can be excluded', () => {
  const p = makeProfile({ existing_life_cover: { employer_group_inr: 3000000, individual_inr: 1000000 } });
  assert.equal(calculateProtectionGap(p, 10000000, 0).existing_cover_total, 4000000);
  assert.equal(calculateProtectionGap(p, 10000000, 0, { count_employer_group_cover: false }).existing_cover_total, 1000000);
});
test('combination basis', () => {
  assert.equal(combineRequired(10, 6), 6); assert.equal(combineRequired(10, 6, 'max'), 10); assert.equal(combineRequired(10, 6, 'needs'), 6);
  assert.equal(combineRequired(10, 6, 'hlv'), 10); assert.equal(combineRequired(10, 6, 'average'), 8);
});
