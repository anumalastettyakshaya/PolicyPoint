import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyChatIntent,
  getNavigationTarget,
  isAllowedNavigationTarget,
} from '../../src/ai/chatIntent.js';
import { getSuggestedQuestions } from '../../src/ai/languages.js';
import { getGoogleTranslateLanguage, normalizeAppLanguage } from '../../src/i18n/i18n.js';

test('classifies general concepts, product facts, engine results, and casual turns', () => {
  assert.equal(classifyChatIntent({ message: 'How does term insurance protect a family?' }).intent, 'general');
  assert.equal(classifyChatIntent({ message: 'What exclusions does this plan list?' }).intent, 'product');
  assert.equal(classifyChatIntent({ message: 'What is my protection gap?' }).intent, 'calculation');
  assert.equal(classifyChatIntent({ message: 'Hi!' }).intent, 'casual');
});

test('navigation resolves only to the actual application routes', () => {
  assert.equal(getNavigationTarget('Where can I see my coverage results?'), '/coverage');
  assert.equal(getNavigationTarget('How do I book an advisor?'), '/advisors');
  assert.equal(getNavigationTarget('Open the claims trust test'), '/claims-check');
  assert.equal(getNavigationTarget('Open this selected plan', { selectedProductId: 'SAF-TERM-01' }), '/plans/SAF-TERM-01');
  assert.equal(getNavigationTarget('मैं सैंपल प्लान कहाँ देख सकता हूँ?'), '/explore');
  assert.equal(getNavigationTarget('सैंपल प्लान कहाँ दिखाएँ?'), '/explore');
  assert.equal(getNavigationTarget('నమూనా ప్లాన్‌లను ఎక్కడ చూడగలను?'), '/explore');
  assert.equal(getNavigationTarget('मैं अपना कवरेज आकलन कैसे करूँ?'), '/assess');
  assert.equal(getNavigationTarget('నా కవరేజ్ అంచనాను ఎలా చేయాలి?'), '/assess');
  assert.equal(isAllowedNavigationTarget('/assess'), true);
  assert.equal(isAllowedNavigationTarget('/admin'), false);
  assert.equal(isAllowedNavigationTarget('https://example.test'), false);
});

test('classifies localized navigation suggestions', () => {
  assert.deepEqual(classifyChatIntent({ message: 'నమూనా ప్లాన్‌లను ఎక్కడ చూడగలను?' }), {
    intent: 'navigation',
    route: '/explore',
  });
  assert.deepEqual(classifyChatIntent({ message: 'मैं अपना कवरेज आकलन कैसे करूँ?' }), {
    intent: 'navigation',
    route: '/assess',
  });
});

test('suggestions are localized and product-specific suggestions require a selected product', () => {
  const english = getSuggestedQuestions('en');
  assert.ok(english.some((question) => question.includes('term insurance')));
  assert.ok(!english.some((question) => question.includes('this plan')));

  const hindi = getSuggestedQuestions('hi', { selectedProductName: 'Saffron Example' });
  const telugu = getSuggestedQuestions('te', { hasCalculationResult: true });
  assert.ok(hindi.some((question) => question.includes('Saffron Example')));
  assert.ok(telugu.some((question) => question.includes('గ్యాప్')));
});

test('normalizes the existing i18next and Google Translate language codes', () => {
  assert.equal(normalizeAppLanguage('hi-IN'), 'hi');
  assert.equal(normalizeAppLanguage('te'), 'te');
  assert.equal(normalizeAppLanguage('fr-FR'), null);
  assert.equal(getGoogleTranslateLanguage('googtrans=/en/te'), 'te');
  assert.equal(getGoogleTranslateLanguage('googtrans=/en/fr'), null);
});
