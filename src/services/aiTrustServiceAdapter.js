import { answerFromEvidence, isSimpleClosing, isSimpleGreeting } from '../ai/answerEngine.js';
import { sanitizeCalculationContext } from '../ai/retriever.js';
import { classifyChatIntent } from '../ai/chatIntent.js';
import { getLocalizedCopy } from '../ai/languages.js';
import { normalizeApiBaseUrl } from './apiClient.js';

const MAX_CHAT_MESSAGE_LENGTH = 1000;

async function askPlanChatbot({
  message,
  selectedProductId = null,
  calculationContext = null,
  explanationMode,
  history = [],
  assessmentSummary = null,
  language = 'en',
  fetchImpl = globalThis.fetch,
  knowledgeBase: suppliedKnowledgeBase = null,
}) {
  const trimmed = String(message ?? '').trim();
  if (!trimmed || trimmed.length > MAX_CHAT_MESSAGE_LENGTH) {
    throw new Error(`Enter a question up to ${MAX_CHAT_MESSAGE_LENGTH} characters.`);
  }
  const knowledgeBase = suppliedKnowledgeBase
    ?? (await import('../ai/knowledgeBase.js')).officialKnowledgeBase;
  const safeSelectedProductId = knowledgeBase.products.some(
    (product) => product.product_id === selectedProductId,
  ) ? selectedProductId : null;
  const safeCalculationContext = sanitizeCalculationContext(calculationContext, safeSelectedProductId);
  const safeExplanationMode = ['beginner', 'experienced'].includes(explanationMode)
    ? explanationMode
    : undefined;
  const safeHistory = Array.isArray(history) ? history.slice(-12) : [];

  const localAnswer = answerFromEvidence({
      message: trimmed,
      selectedProductId: safeSelectedProductId,
      calculationContext: safeCalculationContext,
      explanationMode: safeExplanationMode,
      knowledgeBase,
      history: safeHistory,
      language,
    });
  const intent = classifyChatIntent({
    message: trimmed,
    selectedProductId: safeSelectedProductId,
    products: knowledgeBase.products,
    calculationContext: safeCalculationContext,
  }).intent;
  const copy = getLocalizedCopy(language);
  const fallback = (notice) => {
    if (localAnswer.citations.length > 0) {
      return {
        ...localAnswer,
        mode: 'grounded-fallback',
        intent,
        language,
        ...(notice ? { notice } : {}),
      };
    }
    return {
      answer: copy.assistantApiUnavailable ?? getLocalizedCopy('en').assistantApiUnavailable,
      citations: [],
      mode: 'assistant-unavailable',
      intent,
      language,
      ...(notice ? { notice } : {}),
    };
  };

  if (safeHistory.length === 0 && (isSimpleGreeting(trimmed) || isSimpleClosing(trimmed))) {
    return fallback();
  }

  const baseUrl = normalizeApiBaseUrl(import.meta.env?.VITE_API_BASE_URL);

  try {
    const response = await fetchImpl(`${baseUrl.replace(/\/$/, '')}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: trimmed,
        selectedProductId: safeSelectedProductId,
        calculationContext: safeCalculationContext,
        explanationMode: safeExplanationMode,
        history: safeHistory,
        language,
        ...(assessmentSummary ? { assessmentSummary } : {}),
      }),
    });
    if (!response.ok) {
      const error = new Error(`Assistant API returned HTTP ${response.status}.`);
      error.status = response.status;
      throw error;
    }
    const payload = await response.json();
    if (typeof payload?.answer !== 'string' || !Array.isArray(payload.citations)) {
      throw new Error('Assistant API returned an invalid response.');
    }
    return {
      ...payload,
      mode: payload.mode ?? 'grounded-fallback',
      intent: payload.intent ?? intent,
      language: payload.language ?? language,
    };
  } catch (requestError) {
    const baseNotice = copy.assistantApiUnavailable ?? getLocalizedCopy('en').assistantApiUnavailable;
    const notice = requestError?.status ? `${baseNotice} (HTTP ${requestError.status}).` : baseNotice;
    return fallback(notice);
  }
}

function normalizeClaimsTrustInput(input) {
  if (typeof FormData !== 'undefined' && input instanceof FormData) {
    const file = input.get('document') ?? input.get('file') ?? null;
    const fields = {};
    for (const [key, value] of input.entries()) {
      if (key !== 'document' && key !== 'file' && typeof value === 'string') {
        fields[key] = value;
      }
    }
    return { fields, file, onProgress: undefined };
  }
  return input ?? {};
}

async function runClaimsTrustCheck(input) {
  const { fields, file, onProgress } = normalizeClaimsTrustInput(input);
  if (!file) throw new Error('Choose a fictional sample policy document.');
  const [
    { extractDocumentText },
    { extractPolicyFields },
    { buildClaimsTrustReport, comparePolicyFields },
  ] = await Promise.all([
    import('../document/ocrService.js'),
    import('../document/fieldExtractor.js'),
    import('../document/documentComparator.js'),
  ]);
  const pages = await extractDocumentText(file, { onProgress });
  const extracted = extractPolicyFields(pages);
  return {
    ...buildClaimsTrustReport(comparePolicyFields(fields, extracted), { pages }),
    pages,
  };
}

export const aiTrustAdapter = Object.freeze({
  askPlanChatbot,
  runClaimsTrustCheck,
});
