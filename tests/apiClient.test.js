import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeApiBaseUrl } from '../src/services/apiClient.js';

test('normalizes API origins and paths to the mounted /api service', () => {
  assert.equal(normalizeApiBaseUrl(undefined), '/api');
  assert.equal(normalizeApiBaseUrl('/api/'), '/api');
  assert.equal(normalizeApiBaseUrl('https://example.test'), 'https://example.test/api');
  assert.equal(normalizeApiBaseUrl('/backend'), '/backend/api');
  assert.equal(normalizeApiBaseUrl('http://localhost:5000/api/'), 'http://localhost:5000/api');
});
