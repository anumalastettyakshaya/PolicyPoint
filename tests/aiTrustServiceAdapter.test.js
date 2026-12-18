import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { aiTrustAdapter } from '../src/services/aiTrustServiceAdapter.js';

const knowledgeBasePath = new URL('../src/ai/knowledge-base/', import.meta.url);
const knowledgeBase = {
  products: JSON.parse(await readFile(new URL('products.json', knowledgeBasePath), 'utf8')),
  glossary: await readFile(new URL('glossary.md', knowledgeBasePath), 'utf8'),
  assistantData: JSON.parse(await readFile(new URL('assistant-data.json', knowledgeBasePath), 'utf8')),
};

test('makes API downtime explicit when no verified local answer exists', async () => {
  const result = await aiTrustAdapter.askPlanChatbot({
    message: 'How does insurance pooling work?',
    knowledgeBase: { products: [], glossary: '', assistantData: {} },
    fetchImpl: async () => {
      throw new TypeError('Failed to fetch');
    },
  });

  assert.equal(result.mode, 'assistant-unavailable');
  assert.equal(result.intent, 'general');
  assert.match(result.answer, /assistant service could not be reached/i);
  assert.doesNotMatch(result.answer, /couldn’t find that detail/i);
});

test('uses verified local evidence during API downtime and reports the outage', async () => {
  const result = await aiTrustAdapter.askPlanChatbot({
    message: 'What is HLV?',
    knowledgeBase,
    fetchImpl: async () => {
      throw new TypeError('Failed to fetch');
    },
  });

  assert.equal(result.mode, 'grounded-fallback');
  assert.ok(result.citations.length > 0);
  assert.match(result.answer, /HLV estimates/i);
  assert.match(result.notice, /assistant service could not be reached/i);
});
