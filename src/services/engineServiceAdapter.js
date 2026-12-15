// Adapter for Member C (feature/recommendation-engine)
// Expected modules from Member C: hlvCalculator, needsCalculator, protectionGap, productMatcher, premiumEstimator, ulipEstimator, lifeEventSimulator
import { apiRequest } from './apiClient';

export const engineAdapter = {
  async fetchOfficialCatalogue() {
    // Expects the 14 official products from Member C / backend
    return apiRequest('/products');
  },
  async calculateCoverageAndRecommend(assessmentPayload) {
    // Expects: { hlv, needs, protectionGap, assumptions, recommendations }
    return apiRequest('/engine/evaluate', {
      method: 'POST',
      body: JSON.stringify(assessmentPayload),
    });
  },
  async recalculatePremium({ productId, sumAssured, tenure, paymentFrequency, riderIds, age, gender, smoker }) {
    // Must return official rate-table value or { available: false, reason } — never invented rates
    return apiRequest('/engine/quote', {
      method: 'POST',
      body: JSON.stringify({
        productId,
        sumAssured,
        tenure,
        paymentFrequency,
        riderIds,
        age,
        gender,
        smoker,
      }),
    });
  },
  async simulateLifeEvent({ baseAssessment, eventType, eventDelta }) {
    // Expects before/after HLV, Needs, Protection Gap, and updated product shortlist
    return apiRequest('/engine/simulate-event', {
      method: 'POST',
      body: JSON.stringify({ baseAssessment, eventType, eventDelta }),
    });
  },
};
