import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const originalApiKey = process.env.GEMINI_API_KEY;
process.env.GEMINI_API_KEY = '';
const [{ default: chatHandler }, { default: statusHandler }] = await Promise.all([
  import('../../api/ai/chat.js'),
  import('../../api/ai/status.js'),
]);
if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
else process.env.GEMINI_API_KEY = originalApiKey;

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
}

test('Vercel SPA fallback excludes API routes while preserving app routes', async () => {
  const config = JSON.parse(await readFile(new URL('../../vercel.json', import.meta.url), 'utf8'));
  const spaRewrite = config.rewrites.find((rewrite) => rewrite.destination === '/index.html');
  assert.ok(spaRewrite);
  const routePattern = new RegExp(`^${spaRewrite.source}$`);

  assert.equal(routePattern.test('/api/ai/status'), false);
  assert.equal(routePattern.test('/api/ai/chat'), false);
  assert.equal(routePattern.test('/assess'), true);
});

test('Vercel AI status returns JSON-compatible configuration without exposing credentials', () => {
  const response = createResponse();
  statusHandler({ method: 'GET' }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.payload.geminiConfigured, false);
  assert.equal(response.payload.mode, 'grounded-fallback');
  assert.equal(response.payload.model, null);
  assert.equal(JSON.stringify(response.payload).includes('GEMINI_API_KEY'), false);
});

test('Vercel chat endpoint processes a valid message through existing grounded fallback', async () => {
  const response = createResponse();
  await chatHandler({ method: 'POST', body: { message: 'What is HLV?', language: 'en' } }, response);

  assert.equal(response.statusCode, 200);
  assert.match(response.payload.answer, /Human Life Value|HLV/i);
  assert.ok(Array.isArray(response.payload.citations));
  assert.equal(response.payload.mode, 'grounded-fallback');
  assert.equal(response.payload.notice, undefined);
});

test('Vercel chat fallback follows selected language for English questions', async () => {
  const response = createResponse();
  await chatHandler({ method: 'POST', body: { message: 'What is HLV?', language: 'te' } }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.payload.language, 'te');
  assert.match(response.payload.answer, /[\u0C00-\u0C7F]/);
});

test('Vercel chat endpoint rejects invalid input and unsupported methods', async () => {
  const invalidResponse = createResponse();
  await chatHandler({ method: 'POST', body: { message: '' } }, invalidResponse);
  assert.equal(invalidResponse.statusCode, 400);
  assert.match(invalidResponse.payload.error, /Message must be/i);

  const methodResponse = createResponse();
  await chatHandler({ method: 'GET' }, methodResponse);
  assert.equal(methodResponse.statusCode, 405);
  assert.equal(methodResponse.headers.Allow, 'POST');
});

test('Vercel status endpoint rejects unsupported methods', () => {
  const response = createResponse();
  statusHandler({ method: 'POST' }, response);
  assert.equal(response.statusCode, 405);
  assert.equal(response.headers.Allow, 'GET');
});
