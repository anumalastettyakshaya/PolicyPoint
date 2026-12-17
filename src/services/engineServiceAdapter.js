// Adapter for Member C's engine (feature/recommendation-engine). Endpoints are served by server/routes/engineRoutes.js.
// Every figure shown in the UI comes from these calls - nothing is calculated in the browser.
import { apiRequest } from './apiClient';

// The quote endpoint needs the customer's answers for underwriting limits (income multiples, existing cover).
// BenefitTweaker only passes age/gender/smoker, so the last evaluated assessment is remembered for this browser session.
let lastAssessment = null;
const KEY = 'policyplan.lastAssessment';
const remember = (a) => {
  lastAssessment = a;
  try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch { /* storage unavailable: fine */ }
};
const recall = () => {
  if (lastAssessment) return lastAssessment;
  try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; }
};

export const engineAdapter = {
  // 14 official products as UI view-models: { products: [{ productId, productName, productType, summary, benefits, exclusions, minEntryAge, ... }] }
  async fetchOfficialCatalogue() {
    return apiRequest('/engine/catalogue');
  },

  // Request: the Stage 1 payload. Response:
  // { calculation: { hlvCover, needsCover, recommendedRequiredCover, existingLifeCover, protectionGap, needsBreakdown[], assumptions[], explanations },
  //   recommendations: [{ productId, productName, productType, matchReason, tradeOffs, recommendedSumAssured, recommendedTenure, minSumAssured, maxSumAssured, minTenure, maxTenure, availableRiders[] ... }],
  //   notRecommended: [{ productId, productName, reasons[] }], message }
  async calculateCoverageAndRecommend(assessmentPayload) {
    const res = await apiRequest('/engine/evaluate', { method: 'POST', body: JSON.stringify(assessmentPayload) });
    remember(assessmentPayload);
    return res;
  },

  // Returns an official rate-table premium, or { available: false, code, reason } - never an invented rate.
  async recalculatePremium({ productId, sumAssured, tenure, paymentFrequency, riderIds, age, gender, smoker }) {
    return apiRequest('/engine/quote', {
      method: 'POST',
      body: JSON.stringify({ productId, sumAssured, tenure, paymentFrequency, riderIds, age, gender, smoker, assessment: recall() }),
    });
  },

  // Returns { beforeGap, afterGap, beforeHlv, afterHlv, beforeNeeds, afterNeeds, notes[], afterRecommendations[], disclaimer }
  async simulateLifeEvent({ baseAssessment, eventType, eventDelta }) {
    return apiRequest('/engine/simulate-event', {
      method: 'POST',
      body: JSON.stringify({ baseAssessment, eventType, eventDelta }),
    });
  },
};
