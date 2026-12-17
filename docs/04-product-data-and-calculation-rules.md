# 04 — Product Data & Calculation Rules (Member C)

Owner: Member C · Branch: `feature/recommendation-engine` · Status: engine + HTTP API complete, 64 tests passing, verified over real HTTP against the team's Express server.
Everything here uses **only** the organiser's BFSI-02 data pack. No premium, rate, product, advisor or customer value is invented.

## 1. How to use the engine

```js
import { runAssessment, simulateLifeEvent, sliderConfig, explore } from 'src/engine/index.js';

const result = runAssessment(profile, { mode: 'monthly' });   // Stages 1-3 in one call
if (!result.valid) showErrors(result.validation.errors);       // field-level messages for the form
```

| Function | Use it for | Used by |
|---|---|---|
| `validateProfile(profile)` | Stage 1 validation → `{valid, errors[{field,code,message}], warnings[]}` | B (form), A (before saving) |
| `runAssessment(profile, opts)` | HLV + Needs + protection gap + ranked products + chart data | B (Stages 2–3), D (chatbot context) |
| `sliderConfig(productId, profile)` | Allowed SA / term / payment option / mode / riders / ULIP premium range | B (slider limits) |
| `explore(productId, profile, selection)` | Re-price one chosen combination from the official data | B (slider `onChange`) |
| `simulateLifeEvent(profile, event, opts)` | Before/after values + chart series | B (life-event panel) |
| `calculateHLV / calculateNeeds / calculateProtectionGap` | Individual, independently testable calculators | tests, D |

**Input shape** = the organiser's `customer_profiles.json` record (nested). A flat form object using the CSV column names also works (`fromFlat`). A can store the nested shape directly.
**Options:** `mode` (annual / half_yearly / quarterly / monthly, default monthly), `budgetMonthly`, `requiredBasis` (`needs` default | `hlv` | `max` | `average`), `assumptions` (overrides), `includeRetirementGoals`, `allowSinglePay`, `limit`.
Sample output: `docs/sample-assessment-output.json`.

**Runs in:** browser (Vite) or Node ≥ 20 (ES modules, JSON imports with `with { type: 'json' }`). No dependencies. Engine has no database code — A only needs to supply the profile.

## 2. Data import (`scripts/importData.js`)

Converts the organiser pack into `src/data/*.json`, preserves original IDs, and **fails if any count differs** from the README:
14 products · 5 riders · 39,588 rate rows · 4 ULIP funds · 328 mortality rows · 200 customers · 371 goals.
Premium rates are stored as a nested lookup `rates[product][paymentOption][entryAge][gender][smoker][term]`. A missing key means the combination is **not allowed**.

## 3. Human Life Value (HLV)

```
Year k = 1..N:   contribution_k = income × (1+g)^(k−1) × (1 − self_share)
HLV = Σ contribution_k / (1+r)^k
```
- N = `retirement_age − age` (60 default). g = customer's own expected growth (else default 6%). r = 7% post-tax return. self_share = 30%.
- **Retired:** pension counted until life expectancy (85), growth 0.
- **Homemaker, no income:** ₹3,00,000/yr service value, grown at general inflation, no self-spending deduction.
- Age ≥ retirement age (and not retired): HLV = 0.

## 4. Needs Approach

```
Gross needs = loans + family living expenses (PV) + goals (PV) + emergency fund + final expenses
Net needs   = max(0, Gross needs − liquid savings − market investments)
```
- **Loans:** total outstanding principal (all loan types).
- **Living expenses:** `monthly × 12 × (1 − 25%)` (the insured's own share stops), minus a working spouse's income, grown at 5.5% inflation, discounted at 7%, over the **support period** = the longest of: insured's remaining working years · youngest child to age 25 · non-working spouse to age 85 · oldest-living parent to age 85. No dependants → 0.
- **Goals:** `today_amount × (1+inflation)^years`, discounted at 7% (education 8%, others 5.5%). **Retirement goals are excluded by default** (they fund the insured's own retirement, not the family's protection) and shown with the reason; switch on with `includeRetirementGoals`.
- **Emergency fund:** 6 months of household expenses (only with dependants). **Final expenses:** ₹1,50,000.
- **Assets:** retirement savings (EPF/PPF/NPS) are **not** counted (organiser default `false`). Reported separately as `retirement_savings_excluded`.
- Existing life cover is **not** subtracted here (done once in the gap step → no double counting).

## 5. Protection gap

```
Required cover = Needs approach (net needs) → rounded UP to a multiple of ₹5,00,000      [default basis "needs"]
Protection gap = Required − Existing life cover      Additional cover required = max(0, gap)
```
**Why Needs is the primary figure:** HLV values the income stream whether or not anyone depends on it, so for a single high earner it would recommend cover nobody needs. Needs measures what the family would actually require, and it responds to life events (marriage, child, loan). **HLV is the cross-check:** both are always shown, and `protection_gap.hlv_cross_check.needs_exceeds_hlv` warns when family needs exceed the economic value of the income (insurers may limit cover then). Other bases are available: `hlv`, `max` (higher of both), `average`.
Existing = individual cover + employer group cover (counted by default; toggle `count_employer_group_cover`). Health, vehicle and home insurance are never inputs. Over-cover is reported as `over_insured_by`.

## 6. Premiums (README §6, implemented exactly)

**Non-linked (Term, Whole Life, Endowment)**
1. Rate = exact row in `premium_rates` (product, payment option, entry age, term, gender, smoker). **No row → `available:false`, code `rate_not_available`.** Never interpolated.
2. `base annual = rate × (SA/1000) × SA-band factor`
3. Riders: per-1000 or %-of-base, × smoker multiplier; limits (entry age, rider SA ≤ base SA and ≤ ₹1 cr, WOP age+term ≤ 70, category caps 30% other / 100% health, no riders on single pay, cover stops at `max_cover_age`). Rejected riders are returned with the reason.
4. `instalment = round_half_up(annual × modal factor)`; base and each rider rounded **separately**.
5. Single pay: one-time premium, no modal factor.

Verified against the README worked example: rate 1.044 → ₹10,440 → ₹914 + rider ₹131 = **₹1,045 / month** (unit test).

**ULIP:** customer picks the annualised premium (₹24,000–₹25 lakh etc. per product); `SA = premium × allowed multiple` (by entry age); instalment = premium ÷ instalments, no loading. Projection (monthly): allocation charge → units; − admin charge; − mortality charge `(rate/12) × max(DB − fund, 0)/1000`; growth at `(gross − FMC)^(1/12)`; death benefit = max(SA, fund, 105% of premiums paid). Scenarios 4% and 8% gross from the organiser file. **Illustrations only, not guaranteed.**

## 7. Eligibility & cover caps (README §6.3)

Entry age range · NRI flag · minimum income · maturity age · SA range and step · rate-table existence (covers term and payment-option rules).
Caps are checked on the **whole basket**: existing *individual* cover + all new SA ≤ income multiple for the age band (25×/20×/15×/12×/10×); new non-term SA ≤ 10× income. Employer cover is not counted for caps. Non-earners: need a working spouse; capped by product limit and a multiple of spouse income.

## 8. Recommendation logic (rule-based, explainable)

- **Tier 1 – Protection (Term Life):** cover sized to the protection gap, reduced to what the monthly budget buys (per band, so band jumps don't mislead). Loan Cover is sized to loans but **scored against the full gap**.
- **Tier 2 – Goals/Savings (Whole Life, Endowment, ULIP):** sized to savings goals (child education/marriage, house, parents' care), using only the **budget left after the best protection plan**. Child Plan needs a child aged 0–15. Single-premium plans are skipped unless `allowSinglePay`.
- **Score 0–100** = protection fit (0–40; 0–15 for savings plans) + budget fit (0–25) + purpose fit (0–25, per-variant rules) + tenure fit (0–10). Every card returns `score_breakdown`, `reasons[]` and `warnings[]`.
- If nothing fits: `shortlist = []`, a `message`, and the reason for **every** rejected product in `ineligible[]`.
- Payment option / term: nearest available official term to the preferred term (else the family-support period); all feasible payment options are returned in `payment_options[]`.

## 9. Life-event simulator

Events: `marriage`, `child`, `home_loan`, `income_change`, `dependants_change`. Applies the event to a copy of the profile and re-runs the same calculators. Returns `before`, `after`, `delta`, `chart.series[{label,before,after}]`, notes and a disclaimer. Defaults not supplied by the user (child education cost, home-loan rate/term) are **medians of the organiser dataset**, not invented. Extra monthly expenses default to 0 — the UI should ask for them.

## 10. Output contract (stable field names)

`runAssessment()` → `{ valid, validation, profile_id, as_of_date, assumptions_used, hlv, needs, protection_gap, products, chart }`
- `hlv.human_life_value`, `hlv.assumptions`, `hlv.explanation[]`, `hlv.schedule[]`
- `needs.components[{key,label,amount,detail}]`, `needs.goals[]`, `needs.net_needs`, `needs.usable_assets`, `needs.explanation[]`
- `protection_gap.{required_cover, existing_cover_total, additional_cover_required, over_insured_by, status, explanation[]}`
- `products.{shortlist[], all_eligible[], by_type{}, ineligible[], recommended_basket, message}`
- card: `{rank, product_id, product_name, product_type, role, score, score_breakdown, sum_assured, policy_term_years, payment_option, mode, monthly_premium, within_budget, coverage_of_target_pct, reasons[], warnings[], benefits{}, payment_options[], quote{}}`
- `chart.cover_comparison[]`, `chart.needs_breakdown[]`, `chart.hlv_schedule[]`

Unavailable pricing always looks like `{available:false, code, reason}`. Codes: `rate_not_available`, `age_out_of_range`, `sum_assured_out_of_range`, `sum_assured_step`, `maturity_age_exceeded`, `payment_option_not_offered`, `mode_not_offered`, `cover_cap_exceeded`, `not_eligible`, `premium_out_of_range`, `multiple_not_allowed`, `term_not_allowed`.

**Rules for the UI and chatbot:** never recompute a premium or cover figure; call the engine. D should quote `reasons`, `warnings`, `benefits` and `explanation[]` as trusted context.

## 11. Testing

`npm run test:engine` → 64 tests: closed-form HLV checks, hand-computed Needs cases, gap flooring, README worked example, half-up rounding, missing-rate handling, rider caps, eligibility/caps (README examples), slider/explore, life events, and a sweep proving all 200 organiser profiles validate, run, stay inside budget and trace to official rates.

## 12. Decisions the team should confirm (all are changeable options)

| Decision | Current default | Change via |
|---|---|---|
| Required cover basis | `needs` (HLV shown as a cross-check) | `requiredBasis`: `needs` / `hlv` / `max` / `average` |
| Employer group cover counts as existing cover | yes | `assumptions.count_employer_group_cover` |
| Retirement goals in Needs | excluded | `includeRetirementGoals` |
| Retirement savings are available assets | no | `assumptions.count_retirement_savings_as_available_assets` |
| Health conditions / BMI | not used (organiser tables assume standard health); shown as a warning | — |
| Single-premium plans | skipped in auto-recommendation | `allowSinglePay` |
| Budget compared as | monthly-equivalent of the chosen mode | `mode` |

## 13. Known limitations

- Rider cap uses annual premiums; rider cover ends at `max_cover_age`, shown in `pays_until_age` (total-premium figures account for it).
- ULIP fund projections use the README's single simplification, a single fund per quote.
- Taxes, surrender values and declared bonuses are not modelled (not in the pack).
- Scoring weights are heuristics for a transparent demo, not actuarial advice.

## 14. HTTP API (mounted at `/api/engine` by `server/index.js`)

Handlers: `server/routes/engineHandlers.js` (no Express import, unit-tested) · Router: `server/routes/engineRoutes.js`.
Errors always include `message` (shown by `apiClient.js`) and `error.code`. Invalid answers → **422** `{message, valid:false, validation:{errors[]}}`.
An unsupported premium combination is a normal answer: **HTTP 200** `{available:false, code, reason}`.

| Route | Request | Response |
|---|---|---|
| `GET /api/engine/catalogue` | - | `{count:14, products:[view-model]}` (camelCase, `productType` = Term / Whole Life / Endowment / ULIP) |
| `POST /api/engine/evaluate` | the Stage 1 payload | `{calculation, recommendations[], notRecommended[], basket, message, chart}` |
| `POST /api/engine/quote` | `{productId, sumAssured, tenure, paymentFrequency, riderIds[], age, gender, smoker, assessment?}` | priced quote or `{available:false, reason}` |
| `POST /api/engine/simulate-event` | `{baseAssessment, eventType, eventDelta}` | `{beforeGap, afterGap, beforeHlv, afterHlv, beforeNeeds, afterNeeds, notes[], afterRecommendations[], disclaimer}` |
| `POST /api/engine/slider-config` | `{productId, assessment}` | allowed ranges for the sliders |
| `POST /api/engine/validate` | the Stage 1 payload | `{valid, errors[], warnings[]}` |

Native (rich-profile, snake_case) payloads are also accepted on `evaluate`, `quote`, `simulate-event` when the body has `profile` / `product_id` (see sections 1 and 10); `GET /api/engine/catalogue/native` returns the raw products, riders and funds.

### 14.1 Web questionnaire → engine mapping (nothing invented)

| Form field | Engine meaning |
|---|---|
| `gender` "Male"/"Female" | lower-cased for the rate table |
| `smoker` boolean | `smoker` / `non_smoker` |
| `dependantsCount` | number of dependants, **ages unknown** → supported for the insured's remaining working years (the longest horizon the form lets us justify) |
| `outstandingLoans` | one loan of type `other` |
| `existingLifeCover` | individual life cover (employer cover is not asked) |
| `usableSavings` | liquid savings (retirement savings = 0) |
| `goals[{goalName,targetAmount,targetYears}]` | type read from the name: college/school → education, wedding/marriage → marriage, house/home → house purchase, retire/pension → retirement (excluded from Needs, shown with the reason), otherwise "other"; due year = this year + `targetYears` |
| `desiredTenure` | preferred policy term |
| `affordableMonthlyPremium` | monthly budget |
| `paymentFrequency` | premium mode (Annual / Half-Yearly / Quarterly / Monthly) |
| age ≥ retirement age (60) | treated as retired (income = pension) |
| not asked | risk appetite → `medium`; income growth → default 6% |

For sharper results the form can later add spouse age/working/income, children's ages, parents' ages and loan details; the engine already supports them through the native `profile` payload.

### 14.2 Quote behaviour for the sliders

- Payment option is not a slider: the **cheapest annual outflow** among the options offered at that tenure is used (`regular` for term plans) and returned as `paymentOption`. Callers may pass `paymentOption` to force one.
- **Whole life:** the term is fixed by age (to 99/100), so `tenure` is ignored and the real term is returned.
- **ULIP:** the "sum assured" slider is converted to an annualised premium (`SA ÷ highest allowed multiple`, rounded to ₹1,000, within the product's range); the resulting SA is returned. `ulipBreakdown` holds fund, charges and the 4% / 8% illustrations, marked `guaranteed:false`.
- **Riders** arrive as ids only, so rider cover defaults to the largest amount the rider rules allow (not above the base cover), halved until the rider premium cap is met. The cover used is returned in `riders[].sumAssured`; rejected riders come back with the reason.
- Without `assessment` only age, gender and smoker are known, so pricing is exact but underwriting caps are not checked (`underwritingChecked:false`). The updated adapter sends the last evaluated assessment automatically.

### 14.3 Life-event mapping (eventDelta is one ₹ amount)

| eventType | eventDelta means | Notes returned |
|---|---|---|
| `marriage` | spouse's annual income (0 = not working) | spouse age assumed = yours |
| `child` | child-education goal today's cost (blank → dataset median) | child age 0; education assumed to start at 18 |
| `home_loan` | loan amount (required) | rate and term default to dataset medians |
| `income_increase` | annual income increase (required) | raises HLV; Needs is unchanged |
| `education_goal` | goal today's cost (blank → dataset median) | due in the dataset's median years-ahead |
