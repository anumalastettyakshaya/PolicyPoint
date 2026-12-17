// HTTP handlers for the recommendation engine (Member C). No Express import here so they can be unit-tested directly.
// Two request styles are accepted:
//   1) the web app's own payloads (camelCase, as sent by src/services/engineServiceAdapter.js)  -> web-shaped responses
//   2) native engine payloads ({ profile, ... } / { product_id, profile, selection })              -> native engine responses
import { runAssessment, sliderConfig, explore, simulateLifeEvent, validateProfile, normalizeProfile, EVENT_TYPES, products, riders } from '../../src/engine/index.js';
import { ulipFunds } from '../../src/engine/data.js';
import { catalogue, evaluateWeb, quoteWeb, simulateWeb } from '../../src/engine/webAdapter.js';

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
// B's apiClient shows `message`, so every error carries one.
const fail = (res, status, code, message, extra = {}) => res.status(status).json({ message, error: { code, ...extra } });
const invalid = (res, validation) => res.status(422).json({ message: validation.errors.map(e => e.message).join(' '), valid: false, validation });

export const handlers = {
  catalogue(_req, res) {
    res.json({ count: products.length, products: catalogue() });
  },
  nativeCatalogue(_req, res) {
    res.json({ count: products.length, products, riders, ulip_funds: ulipFunds });
  },
  validate(req, res) {
    const body = req.body ?? {};
    const profile = body.profile ?? body;
    if (!isObj(profile) || !Object.keys(profile).length) return fail(res, 400, 'profile_required', 'Send the profile to validate.');
    res.json(validateProfile(profile, body.options ?? {}));
  },
  evaluate(req, res) {
    const body = req.body ?? {};
    if (isObj(body.profile)) { // native
      const result = runAssessment(body.profile, body.options ?? {});
      return result.valid ? res.json(result) : invalid(res, result.validation);
    }
    if (!isObj(body) || !Object.keys(body).length) return fail(res, 400, 'profile_required', 'Send the assessment answers in the request body.');
    const out = evaluateWeb(body);
    return out.valid ? res.json(out) : invalid(res, out.validation);
  },
  sliderConfig(req, res) {
    const { product_id: id, productId, profile, assessment } = req.body ?? {};
    const pid = id ?? productId, raw = profile ?? assessment;
    if (!pid || !isObj(raw)) return fail(res, 400, 'invalid_request', '"product_id" and "profile" are required.');
    const v = validateProfile(raw);
    if (!v.valid) return invalid(res, v);
    const cfg = sliderConfig(pid, normalizeProfile(raw));
    return cfg ? res.json(cfg) : fail(res, 404, 'unknown_product', `Unknown product ${pid}.`);
  },
  quote(req, res) {
    const body = req.body ?? {};
    if (body.product_id) { // native
      if (!isObj(body.profile) || !isObj(body.selection)) return fail(res, 400, 'invalid_request', '"product_id", "profile" and "selection" are required.');
      const v = validateProfile(body.profile);
      if (!v.valid) return invalid(res, v);
      return res.json(explore(body.product_id, normalizeProfile(body.profile), body.selection)); // unsupported combos: HTTP 200 {available:false}
    }
    if (!body.productId) return fail(res, 400, 'invalid_request', '"productId" is required.');
    res.json(quoteWeb(body)); // unsupported combos: HTTP 200 {available:false, reason}
  },
  simulateEvent(req, res) {
    const body = req.body ?? {};
    if (isObj(body.profile) && isObj(body.event)) { // native
      if (!EVENT_TYPES.includes(body.event.type)) return fail(res, 400, 'unknown_event', `event.type must be one of: ${EVENT_TYPES.join(', ')}.`);
      const v = validateProfile(body.profile);
      if (!v.valid) return invalid(res, v);
      try { return res.json(simulateLifeEvent(body.profile, body.event, body.options ?? {})); }
      catch (e) { return fail(res, 400, 'event_not_applicable', e.message); }
    }
    if (!isObj(body.baseAssessment) || !body.eventType) return fail(res, 400, 'invalid_request', '"baseAssessment" and "eventType" are required. Complete the assessment first.');
    let out;
    try { out = simulateWeb(body); } catch (e) { return fail(res, 400, 'event_not_applicable', e.message); }
    if (out.valid === false) return invalid(res, out.validation);
    if (out.error) return fail(res, 400, 'event_input_needed', out.error);
    res.json(out);
  },
};
