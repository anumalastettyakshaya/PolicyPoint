import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  answerFromEvidence,
  createPlanChatService,
} from '../../src/ai/answerEngine.js';
import assistantData from '../../src/ai/knowledge-base/assistant-data.json' with { type: 'json' };
import {
  extractAssessmentFieldsFromText,
  getAssessmentMissingFields,
  getAssessmentNextPrompt,
} from '../../src/ai/conversationAgent.js';
import {
  detectLanguageFromText,
  expandMultilingualSearchTerms,
} from '../../src/ai/languages.js';
import { evaluateWeb } from '../../src/engine/webAdapter.js';

const root = new URL('../../src/ai/knowledge-base/', import.meta.url);
const knowledgeBase = {
  products: JSON.parse(await readFile(new URL('products.json', root), 'utf8')),
  glossary: await readFile(new URL('glossary.md', root), 'utf8'),
  assistantData,
};

test('maintains multi-turn question chaining and resolves short replies without repeating questions', () => {
  const history = [];

  const q1 = 'I am 25 years old. Can you recommend an insurance plan?';
  const r1 = answerFromEvidence({ message: q1, history, knowledgeBase });
  assert.match(r1.answer, /Age 25|age 25/i);
  assert.match(r1.answer, /protection.*savings.*both/i);
  history.push({ role: 'user', text: q1 }, { role: 'assistant', text: r1.answer });

  const q2 = 'Both';
  const r2 = answerFromEvidence({ message: q2, history, knowledgeBase });
  assert.match(r2.answer, /dependants/i);
  assert.doesNotMatch(r2.answer, /protection.*savings.*both/i);
  history.push({ role: 'user', text: q2 }, { role: 'assistant', text: r2.answer });

  const q3 = 'Yes, my parents';
  const r3 = answerFromEvidence({ message: q3, history, knowledgeBase });
  assert.match(r3.answer, /annual income/i);
  history.push({ role: 'user', text: q3 }, { role: 'assistant', text: r3.answer });

  const q4 = '8 lakhs per year';
  const r4 = answerFromEvidence({ message: q4, history, knowledgeBase });
  assert.match(r4.answer, /Age: 25/);
  assert.match(r4.answer, /Goal: protection \+ savings/i);
  assert.match(r4.answer, /parents/i);
  assert.match(r4.answer, /₹8,00,000/);
  assert.match(r4.answer, /\| Sample Plan \|/);
  assert.ok(r4.citations.includes('Sample product catalogue'));
  history.push({ role: 'user', text: q4 }, { role: 'assistant', text: r4.answer });

  // Turn 5: Asking about a specific plan after discovery finishes must answer about that plan cleanly
  const r5 = answerFromEvidence({
    message: 'Tell me about Saffron Kesaro Term',
    history,
    knowledgeBase,
  });
  assert.match(r5.answer, /Saffron Kesaro Term/);
  assert.doesNotMatch(r5.answer, /\| Sample Plan \|/);
});

test('resolves product follow-up questions across turns using conversation history', () => {
  const history = [
    { role: 'user', text: 'Tell me about Saffron Kesaro Term' },
    { role: 'assistant', text: 'For Saffron Kesaro Term (fictional sample plan): Pure protection term life cover.' },
  ];

  const followUp = answerFromEvidence({
    message: 'What about its exclusions?',
    history,
    knowledgeBase,
  });

  assert.match(followUp.answer, /Suicide within 12 months/i);
  assert.ok(followUp.citations.some((c) => c.includes('PRD-X4CBUF')));
});

test('extracts typed and voice assessment inputs, supports corrections, and evaluates with real engine', () => {
  const initialForm = {
    age: '',
    dependants: '',
    annualIncome: '',
    monthlyExpenses: '',
    existingCover: '',
    outstandingLoans: '',
    usableSavings: '',
    desiredTenure: '',
    affordableMonthlyPremium: '',
    gender: '',
    paymentFrequency: 'Annual',
    isSmoker: false,
    isSmokerConfirmed: false,
    goals: [{ name: '', targetYear: '', estimatedAmount: '' }],
  };

  // Turn 1: natural multi-field input
  const step1 = extractAssessmentFieldsFromText(
    'I am 30 years old, I earn ₹12 lakhs annually, I have two dependants, and my monthly expenses are ₹45,000.',
    initialForm,
    [],
  );
  assert.equal(step1.updates.age, '30');
  assert.equal(step1.updates.annualIncome, '1200000');
  assert.equal(step1.updates.dependants, '2');
  assert.equal(step1.updates.monthlyExpenses, '45000');

  const missingAfterStep1 = getAssessmentMissingFields(step1.mergedForm);
  assert.equal(missingAfterStep1.length, 1);
  assert.equal(missingAfterStep1[0].key, 'gender');
  assert.match(getAssessmentNextPrompt(step1.mergedForm, step1), /Male or Female/i);

  // Turn 2: conversational correction + gender/smoker + loan + goal
  const history = [
    { role: 'assistant', text: 'What is your gender (Male or Female)?' },
  ];
  const step2 = extractAssessmentFieldsFromText(
    'Male, non-smoker. Actually my income is 15 lakhs, loan 20 lakh, and goal child college 20 lakh in 2036',
    step1.mergedForm,
    history,
  );
  assert.equal(step2.updates.gender, 'Male');
  assert.equal(step2.updates.isSmoker, false);
  assert.equal(step2.updates.isSmokerConfirmed, true);
  assert.equal(step2.updates.annualIncome, '1500000');
  assert.equal(step2.updates.outstandingLoans, '2000000');
  assert.equal(step2.mergedForm.goals[0].name, 'Child College');
  assert.equal(step2.mergedForm.goals[0].targetYear, '2036');
  assert.equal(step2.mergedForm.goals[0].estimatedAmount, '2000000');
  assert.equal(getAssessmentMissingFields(step2.mergedForm).length, 0);

  // Turn 2b: explicit budget phrase must never leak into an existingCover pending slot
  const budgetHistory = [
    { role: 'assistant', text: 'Do you have any existing life cover or loans?', mode: 'assessment-assistant' },
  ];
  const budgetStep = extractAssessmentFieldsFromText(
    'My affordable monthly premium is 2500',
    step2.mergedForm,
    budgetHistory,
  );
  assert.equal(budgetStep.updates.affordableMonthlyPremium, '2500');
  assert.equal(budgetStep.updates.existingCover, undefined);

  // Turn 3: short confirmation triggers calculation intent
  const confirmHistory = [
    { role: 'assistant', text: getAssessmentNextPrompt(step2.mergedForm, step2) },
  ];
  const step3 = extractAssessmentFieldsFromText('yes', step2.mergedForm, confirmHistory);
  assert.equal(step3.wantsCalculation, true);

  // Real Member C engine evaluation matches extracted values cleanly
  const currentYear = new Date().getFullYear();
  const engineInput = {
    age: Number(step2.mergedForm.age),
    gender: step2.mergedForm.gender,
    smoker: Boolean(step2.mergedForm.isSmoker),
    annualIncome: Number(step2.mergedForm.annualIncome),
    monthlyExpenses: Number(step2.mergedForm.monthlyExpenses),
    dependantsCount: Number(step2.mergedForm.dependants),
    existingLifeCover: Number(step2.mergedForm.existingCover || 0),
    outstandingLoans: Number(step2.mergedForm.outstandingLoans || 0),
    usableSavings: Number(step2.mergedForm.usableSavings || 0),
    affordableMonthlyPremium: 3000,
    paymentFrequency: step2.mergedForm.paymentFrequency,
    goals: step2.mergedForm.goals.map((g) => ({
      goalName: g.name,
      targetAmount: Number(g.estimatedAmount),
      targetYears: Math.max(1, Number(g.targetYear) - currentYear),
    })),
  };
  const evaluated = evaluateWeb(engineInput);
  assert.equal(evaluated.valid, true);
  assert.ok(evaluated.calculation.hlvCover > 0);
  assert.ok(evaluated.calculation.needsCover > 0);
  assert.ok(evaluated.calculation.recommendedRequiredCover > 0);
  assert.equal(evaluated.calculation.existingLifeCover, 0);
  assert.equal(evaluated.calculation.protectionGap, evaluated.calculation.recommendedRequiredCover);
  assert.ok(evaluated.recommendations.length > 0);
});

test('supports Telugu, Hindi, code-mixed form filling and short follow-up replies', () => {
  const telugu = extractAssessmentFieldsFromText(
    'నా వయస్సు 30 సంవత్సరాలు, వార్షిక ఆదాయం 12 లక్షలు, ఇద్దరు ఆధారపడినవారు, నెలవారీ ఖర్చు 45000. పురుషుడు',
    {},
    [],
  );
  assert.equal(telugu.updates.age, '30');
  assert.equal(telugu.updates.annualIncome, '1200000');
  assert.equal(telugu.updates.dependants, '2');
  assert.equal(telugu.updates.monthlyExpenses, '45000');
  assert.equal(telugu.updates.gender, 'Male');
  assert.equal(getAssessmentMissingFields(telugu.mergedForm, 'te').length, 0);

  const hindi = extractAssessmentFieldsFromText(
    'मेरी उम्र 32 साल है, सालाना आय 15 लाख, दो लोग आश्रित और मासिक खर्च 50000 है, महिला',
    {},
    [],
  );
  assert.equal(hindi.updates.age, '32');
  assert.equal(hindi.updates.annualIncome, '1500000');
  assert.equal(hindi.updates.dependants, '2');
  assert.equal(hindi.updates.monthlyExpenses, '50000');
  assert.equal(hindi.updates.gender, 'Female');

  // Step-by-step chaining with short "Two people." answer
  const c1 = extractAssessmentFieldsFromText('I am 30 years old and earn 12 lakhs annually, Male.', {}, []);
  assert.equal(c1.updates.age, '30');
  assert.equal(c1.updates.annualIncome, '1200000');
  assert.equal(c1.updates.gender, 'Male');
  const next1 = getAssessmentNextPrompt(c1.mergedForm, c1, 'en');
  assert.match(next1, /monthly household expenses/i);

  const c2 = extractAssessmentFieldsFromText('₹45,000', c1.mergedForm, [
    { role: 'assistant', text: next1, mode: 'assessment-assistant' },
  ]);
  assert.equal(c2.updates.monthlyExpenses, '45000');
  const next2 = getAssessmentNextPrompt(c2.mergedForm, c2, 'en');
  assert.match(next2, /depend/i);

  const c3 = extractAssessmentFieldsFromText('Two people.', c2.mergedForm, [
    { role: 'assistant', text: next2, mode: 'assessment-assistant' },
  ]);
  assert.equal(c3.updates.dependants, '2');
  assert.equal(getAssessmentMissingFields(c3.mergedForm, 'en').length, 0);
});

test('detects language switches, expands multilingual search hints, and instructs Gemini in active language', async () => {
  assert.equal(detectLanguageFromText('టర్మ్ బీమా అంటే ఏమిటి?', 'en').code, 'te');
  assert.equal(detectLanguageFromText('HLV क्या है?', 'en').code, 'hi');
  assert.equal(detectLanguageFromText('Telugu lo cheppandi', 'en').code, 'te');
  assert.match(expandMultilingualSearchTerms('టర్మ్ ప్రీమియం అంటే ఏమిటి?'), /term life insurance.*premium/);

  let capturedInstruction = '';
  let capturedLanguage = '';
  const service = createPlanChatService({
    apiKey: 'test-key',
    knowledgeBase,
    fetchImpl: async (_url, options) => {
      const req = JSON.parse(options.body);
      capturedInstruction = req.systemInstruction.parts[0].text;
      const userPayload = JSON.parse(req.contents[0].parts[0].text);
      capturedLanguage = userPayload.targetLanguage;
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  answer: 'Sum assured అంటే పాలసీలో మీ కుటుంబానికి చెల్లించే హామీ మొత్తం.',
                  evidenceIds: [userPayload.evidence[0].id],
                }),
              }],
            },
          }],
        }),
      };
    },
  });

  const res = await service.askPlanChatbot({
    message: 'Sum assured అంటే ఏమిటి?',
    language: 'te',
  });
  assert.equal(res.mode, 'gemini-grounded');
  assert.equal(res.language, 'te');
  assert.match(capturedInstruction, /Telugu/);
  assert.match(capturedLanguage, /Telugu/);
});
