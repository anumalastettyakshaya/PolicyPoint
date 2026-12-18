import { evaluateWeb, quoteWeb, simulateWeb, catalogue } from '../engine/webAdapter';

const LAST_ASSESSMENT_KEY = 'abhaya_assessment_form';

function remember(payload) {
  try {
    sessionStorage.setItem(LAST_ASSESSMENT_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export const engineServiceAdapter = {
  async getCatalogue() {
    return catalogue();
  },

  async calculateCoverageAndRecommend(assessmentPayload) {
    const res = evaluateWeb(assessmentPayload);
    remember(assessmentPayload);
    return res;
  },

  async recalculatePremium({
    productId,
    sumAssured,
    tenure,
    paymentFrequency,
    riderIds,
    age,
    gender,
    smoker,
    assessment: suppliedAssessment,
  }) {
    let assessment = suppliedAssessment ?? null;
    if (!assessment) {
      try {
        assessment = JSON.parse(sessionStorage.getItem(LAST_ASSESSMENT_KEY) || 'null');
      } catch {
        assessment = null;
      }
    }

    return quoteWeb({
      productId,
      sumAssured,
      tenure,
      paymentFrequency,
      riderIds,
      age,
      gender,
      smoker,
      assessment,
    });
  },

  async simulateLifeEvent({ baseAssessment, eventType, eventDelta }) {
    return simulateWeb({ baseAssessment, eventType, eventDelta });
  },
};

export const engineAdapter = engineServiceAdapter;
export default engineServiceAdapter;