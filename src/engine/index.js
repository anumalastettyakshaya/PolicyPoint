// Public API of the recommendation engine (Member C). Import from here; do not reach into internals.
export { runAssessment, calculateCover } from './assessment.js';
export { calculateHLV } from './hlvCalculator.js';
export { calculateNeeds } from './needsCalculator.js';
export { calculateProtectionGap } from './protectionGap.js';
export { matchProducts } from './productMatcher.js';
export { quoteNonLinked, maxAffordableSum } from './premiumEstimator.js';
export { quoteUlip, projectUlip } from './ulipEstimator.js';
export { sliderConfig, explore } from './explorer.js';
export { simulateLifeEvent, applyEvent, SCENARIO_DEFAULTS, EVENT_TYPES } from './lifeEventSimulator.js';
export { normalizeProfile, validateProfile, fromFlat } from './profile.js';
export { products, riders, customers, getProduct } from './data.js';
