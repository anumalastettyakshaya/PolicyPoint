# AbhayaBima - Intelligent Life Insurance Needs Finder & Digital Advisory Platform

> **Live demo:** [policypoint-omega.vercel.app](https://policypoint-omega.vercel.app/) · **Video demo:** [Watch here](https://drive.google.com/drive/folders/1bzyovESxGLxLnGNnlk4UGndUxNxtIbDs?usp=drive_link) · **Claims Trust sample documents:** [Download](https://drive.google.com/drive/folders/1Wp-jUSmEsr0x3BdhkA_8z4Foe3ranMsF?usp=drive_link)

**An intelligent life-insurance needs finder and digital advisory platform.**
It helps everyday customers work out how much life cover they actually need, see which type of policy fits, explore premium and tenure trade-offs in real time, and book a consultation with a human advisor.

> **Important:** All products, customers and advisors in this project are **synthetic (fictional)**. Results are educational estimates, not an insurance offer, underwriting decision or financial advice.

## In one minute

- **Problem:** Choosing the right life cover is confusing, which leads to under-insurance, mismatched products and abandoned purchases.
- **Our solution:** A four-stage guided journey: **Assess → Understand cover → Explore plans → Talk to an advisor**.
- **Why you can trust it:** Every number comes from deterministic financial formulas (Human Life Value and Needs Approach) and the supplied premium rate tables. No AI is used for calculations or pricing.
- **Quality:** 133 automated tests pass, and the engine runs on all 200 sample customer profiles with zero errors.

## Problem statement coverage

| Required deliverable | Where to see it | Code |
| --- | --- | --- |
| 1. Transparent cover calculation (HLV + Needs Approach) with a visual breakdown | `/coverage` | `src/engine/hlvCalculator.js`, `needsCalculator.js`, `protectionGap.js` |
| 2. Rule-based product mapping across Term, Whole Life, Endowment and ULIP | `/recommendations`, `/explore` | `src/engine/productMatcher.js`, `eligibility.js` |
| 3. Interactive premium and tenure sliders, in real time | `/plans/:productId` | `src/engine/premiumEstimator.js`, `ulipEstimator.js`, `BenefitTweaker.jsx` |
| 4. Working consultation scheduler with advisors | `/advisors` | `server/routes/bookingRoutes.js`, `AdvisorsBookingPage.jsx` |

**Extras beyond the brief:** life-event simulator, Claims Trust Test (document check), Protection Passport, optional AI assistant (Ask Bimu).

## Product journey

1. **Assess needs: `/assess`**
   Enter financial and household details. Inputs are validated, and you choose whether to save your profile or use it once.
2. **Understand coverage: `/coverage`**
   See your Human Life Value, a Needs Approach breakdown, existing cover and your protection gap, with charts.
3. **Explore plans: `/explore`, `/recommendations`, `/plans/:productId`**
   Browse the 14-product catalogue, see *why* a plan was matched, and move premium, tenure and cover sliders. Combinations not in the rate table are shown as unavailable, never guessed.
4. **Talk to an advisor: `/advisors`**
   Browse 15 advisors, pick an open slot and book. Booking is atomic, so the same slot can never be booked twice.

Additional tools: account access (`/auth`), Protection Passport, life events (`/life-events`), Claims Trust Test (`/claims-check`), and the Ask Bimu assistant.

## Screenshots

> Add one real screenshot per stage here, for example:
> `![Stage 1: Assessment](docs/images/stage1-assess.png)`
> `![Stage 2: Coverage](docs/images/stage2-coverage.png)`
> `![Stage 3: Plans and sliders](docs/images/stage3-plans.png)`
> `![Stage 4: Advisor booking](docs/images/stage4-booking.png)`

## How the numbers work

### Human Life Value (HLV)
The present value of the income your family would lose if you died today, after removing the share you spend on yourself.

```
contribution(year k) = income × (1 + growth)^(k−1) × (1 − personal spending share)
HLV = Σ contribution(k) / (1 + discount rate)^k      for k = 1 … working years left
```

Special cases: **retired** customers use pension income until life expectancy with no growth; **homemakers** use the yearly value of household services.

### Needs Approach
What your family would need if you died today, minus what they already have.

```
Gross needs = loans + family living expenses (PV) + future goals (PV)
              + emergency fund + final expenses
Net needs   = Gross needs − usable savings and investments
```

Retirement goals are excluded by default (they fund your own retirement, not your family's protection). Existing life cover is subtracted **once**, in the protection-gap step, so it is never double counted.

### Required cover and protection gap
Required cover defaults to the **Needs Approach**, with HLV shown as a cross-check (the app flags it when Needs is higher than HLV). The result is rounded up to the nearest ₹5,00,000.
`Protection gap = required cover − existing individual cover − employer group cover`

### Default assumptions
All are visible and can be overridden.

| Assumption | Default |
| --- | --- |
| General inflation | 5.5% per year |
| Education inflation | 8% per year |
| Discount rate (post-tax return on payout) | 7% per year |
| Default income growth | 6% per year |
| Retirement age | 60 |
| Personal spending share of income | 30% |
| Household expenses saved after death | 25% |
| Child dependency ends at age | 25 |
| Life expectancy | 85 |
| Emergency fund | 6 months of expenses |
| Final expenses | ₹1,50,000 |
| Homemaker services value | ₹3,00,000 per year |

### Worked example (sample profile CUS-06ISGGSQ)
Age 32, income ₹11,90,000, monthly budget ₹600, no existing life cover.

| Item | Amount |
| --- | --- |
| Outstanding loans | ₹28,10,000 |
| Family living expenses | ₹1,55,23,063 |
| Future goals | ₹51,73,993 |
| Emergency fund | ₹2,91,000 |
| Final expenses | ₹1,50,000 |
| Less: usable savings and investments | −₹13,45,000 |
| **Needs Approach** | **₹2,26,03,056** |
| Human Life Value (cross-check) | ₹2,04,77,115 |
| **Required cover (rounded)** | **₹2,30,00,000** |

Top match for the budget: a Term plan giving ₹74,00,000 cover for about ₹595 a month over 15 years. This shows the budget covers only part of the gap, so the app also lists the cover each alternative plan offers.

### Product matching (rule-based, explainable)
- **Tier 1, Protection (Term plans):** sized to the protection gap and the monthly budget.
- **Tier 2, Goals and savings (Whole Life, Endowment, ULIP):** sized to savings goals, using the budget left after protection.
- **Score (0–100)** = protection fit (0–40) + budget fit (0–25) + purpose fit (0–25) + tenure fit (0–10). Every point has a stated reason shown to the user.
- Plans that do not fit are listed with the reason (age, budget, loan, child age and so on).

### Premium calculation
```
annual premium = rate per ₹1,000 × (sum assured ÷ 1,000) × sum-assured band factor
instalment     = annual premium × modal factor (monthly, quarterly, half-yearly, annual)
```
The rate is looked up in the supplied rate table by product, payment option, age, term, gender and smoker status. If the exact combination is missing, the quote is returned as **unavailable**. Riders and ULIP fund projections follow the same rule-based approach.

## Platform architecture

```mermaid
flowchart LR
    CUSTOMER["Customer"] --> WEB["React + Vite web app<br/>Pages · forms · charts · chat"]

    WEB --> API["Express API<br/>server/index.js"]

    WEB -->|Claims document selected| OCR["Browser-side PDF text extraction<br/>and OCR / comparison"]
    OCR --> REPORT["Claims consistency report<br/>and manual-review warnings"]
    REPORT --> WEB

    API --> AUTH["Auth and profile routes"]
    API --> BOOK["Advisor, slot,<br/>booking, and feedback routes"]
    API --> ENGINE["Deterministic financial engine<br/>HLV · Needs · gap · quotes · recommendations"]
    API --> AI["AI chat service<br/>intent and context routing"]

    AUTH --> SUPA[("Supabase Auth + PostgreSQL<br/>Row Level Security")]
    BOOK --> SUPA
    AUTH --> STORAGE[("Private Supabase Storage<br/>with consent-based document records")]

    DATA[("Supplied synthetic datasets<br/>Products · rates · customers · goals · advisors")] --> ENGINE
    DATA --> KB[("Assistant knowledge base<br/>Product facts · glossary · sample data")]
    KB --> AI

    AI -->|Optional Gemini generation| GEMINI["Google Gemini API<br/>server-side key"]
    ENGINE --> RESULTS["Explainable calculation<br/>and recommendation results"]
    RESULTS --> WEB
    AI --> ANSWER["Answer · citations · notices"]
    ANSWER --> WEB
```

The financial engine is deterministic and uses the supplied product and rate data. Gemini is optional and is never the source of calculations, product rates or policy terms.

## Ask Bimu assistant (optional)

Ask Bimu answers questions about insurance and the customer's results. It keeps recent context for follow-ups, retrieves verified product facts for product questions, and uses the deterministic engine for any calculation. When Gemini is unavailable or an answer cannot be verified, it falls back to grounded local answers or an explicit "unavailable" notice. It also supports browser speech input and read-aloud where the browser allows.

```mermaid
flowchart TD
    U["Customer asks by text<br/>or optional browser voice input"] --> UI["Ask Bimu drawer<br/>App language · chat history · suggestions"]
    UI --> CHAT["POST /api/ai/chat"]
    CHAT --> CTX["Detect language<br/>Resolve follow-up context<br/>Classify intent"]

    CTX -->|General education| GENERAL["Gemini explains<br/>insurance concepts"]

    CTX -->|Product-specific question| RETRIEVE["Retrieve selective<br/>verified evidence"]
    KB[("Local knowledge base<br/>Fictional products · glossary · sample data")] --> RETRIEVE
    RETRIEVE --> GROUNDED["Gemini drafts an answer<br/>from selected evidence"]
    GROUNDED --> CHECK{"Validate evidence IDs<br/>and unsupported numbers"}
    CHECK -->|Valid| PRODUCT["Grounded product answer<br/>with citations"]
    CHECK -->|Invalid / unavailable| FALLBACK["Grounded fallback or<br/>explicit unavailable notice"]

    CTX -->|Calculation question| CALC["Use deterministic<br/>assessment results"]
    CALC -->|No result yet| ASSESS["Continue assessment<br/>or direct to /assess"]
    CALC -->|Premium request| RATE["Require official<br/>rate-table provenance"]

    CTX -->|Assessment input| FORM["Extract, clarify, or correct<br/>assessment details"]
    CTX -->|Navigation request| NAV["Navigate to an<br/>allow-listed route"]

    GENERAL --> RESPONSE["Return answer<br/>and citations / notices"]
    PRODUCT --> RESPONSE
    FALLBACK --> RESPONSE
    CALC --> RESPONSE
    ASSESS --> RESPONSE
    RATE --> RESPONSE
    FORM --> RESPONSE
    NAV --> RESPONSE
    RESPONSE --> UI
    UI --> SPEECH["Optional browser-native<br/>read aloud"]
```

## Try it in 2 minutes

1. Open the [live demo](https://policypoint-omega.vercel.app/).
2. Start at **Assess** and enter details (or pick a sample customer profile).
3. On **Coverage**, read the HLV and Needs breakdown and your protection gap.
4. On **Recommendations**, open the top plan and see *why* it was matched.
5. On the plan page, move the **premium, tenure and cover** sliders and watch the numbers change.
6. On **Advisors**, pick a slot and book a consultation.
7. Optional: try the **Life-event simulator** and the **Claims Trust Test** (sample documents linked above).

## Data, privacy and trust

- **Synthetic data:** 14 products, 5 riders, 4 ULIP funds, 200 customer profiles with 371 goals, 15 advisors and 2,201 consultation slots. All fictional.
- **Transparent calculations:** Every result shows its components and assumptions.
- **No invented pricing:** Premiums come only from valid combinations in the supplied rate data. Missing rates are never estimated from nearby ones.
- **Recommendation limits:** Matching is rule-based. Scores are explainable demo heuristics, not actuarial advice.
- **Consent and access control:** Saving a profile is optional. Supabase Row Level Security limits private data to the signed-in user.
- **AI boundary:** Gemini is optional and server-side only. Do not test with real customer records or policy documents.
- **Claims boundary:** Document comparison runs in the browser. It flags possible mismatches. It does not approve or predict claims. OCR can be wrong, so always check the original.

## Technology

- **Frontend:** React 18, Vite, Tailwind CSS, React Router
- **API:** Node.js, Express
- **Data and accounts:** Supabase (Auth, PostgreSQL, Storage, Row Level Security)
- **Financial engine:** JavaScript, using the supplied rate tables
- **AI (optional):** Google Gemini with local retrieval and validation
- **Document checking:** Browser-side PDF text extraction and OCR
- **Testing:** Node.js built-in test runner

## Getting started

### Prerequisites
- Node.js 18 or newer, and npm
- Supabase project credentials (accounts, profiles, bookings)
- Gemini API key only if you want Gemini-generated chat answers

### Install and configure
```bash
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
```

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Express API address for non-chat backend requests; usually `http://localhost:5000/api` |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Public (anon) Supabase key used by the frontend |
| `GEMINI_API_KEY` | Optional. **Server-side only**, never prefix with `VITE_` |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-3.1-flash-lite` |

In production on Vercel, the chatbot calls the same-origin `GET /api/ai/status` and `POST /api/ai/chat` serverless functions. Configure `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) in the Vercel project environment settings; never expose the key through a `VITE_*` variable. The chatbot does not use `VITE_API_BASE_URL` in production.

Database setup: apply the migrations and seed data as described in [`docs/database-setup.md`](docs/database-setup.md). Never expose the Supabase service-role key to the browser.

### Run
```bash
npm run dev:all        # API and frontend together
# or, in two terminals:
npm run dev:api
npm run dev
```
The API health check is at `/api/health`.

### Try the engine from the command line
```bash
node scripts/runSample.js CUS-06ISGGSQ
```
Prints the HLV, Needs breakdown, required cover and top product matches for one sample customer.

## API overview

| Area | Routes |
| --- | --- |
| Health | `GET /api/health` |
| Authentication | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` |
| Profiles | `POST /api/profiles`, `GET /api/profiles/:userId`, `DELETE /api/profiles/:userId` |
| Products | `GET /api/products` |
| Advisors and bookings | `/api/advisors`, `/api/bookings` |
| Financial engine | `/api/engine/catalogue`, `/evaluate`, `/quote`, `/simulate-event`, `/slider-config`, `/validate` |
| AI assistant | `GET /api/ai/status`, `POST /api/ai/chat` |

## Project structure

```text
src/
  ai/           Chat intent, context, Gemini service, knowledge base
  components/   Shared UI, chatbot, profile and document-check components
  context/      Shared customer journey state
  data/         Supplied and transformed sample datasets
  document/     Local document extraction, comparison, report building
  engine/       HLV, Needs, pricing and recommendation logic
  pages/        Route-level screens
  services/     API adapters and client services
server/         Express app and routes (auth, profile, booking, product, engine)
supabase/       Database migrations and policies
docs/           Project, API, calculation, AI and integration contracts
tests/          Automated tests
```

## Tests and build

```bash
npm test         # 133 tests: engine, API contracts, chatbot, document checks, end to end
npm run build    # production frontend bundle
```

Beyond unit tests, the engine was run on all **200 sample customer profiles** with no errors. Manual check for profile saving: sign in at `/auth`, edit details in the Protection Passport, refresh, and confirm they persist; then test the JSON, Markdown and PDF exports.

## Limitations

- All policies and customers are fictional. This is a demo and educational tool.
- Assumptions and recommendation weights are transparent demo rules, not underwriting or actuarial advice.
- When the monthly budget is small compared to the protection gap, a plan may cover only part of the gap. The app shows this and lists alternatives.
- Missing rate-table combinations stay unavailable; prices are never estimated.
- OCR is English-focused and may misread poor scans or handwriting.
- Gemini output depends on server setup and network access; local fallbacks are used where possible.
- Speech features depend on the browser, permissions and installed device voices.
- Taxes are not modelled. Health conditions are not underwritten; the supplied rate tables assume standard health.
- Without signing in, profile changes stay in the browser session only.

## Future work

- Help customers close large protection gaps (a larger budget, a longer term, or stacking two plans).
- Full multilingual interface (in progress).
- Add-to-calendar and cancel/reschedule for advisor bookings.
- Wider product range and real insurer rate data.

## Team

| Name | Role |
| --- | --- |
| {Thejaswi Gosikonda} | {Backend, database and booking APIs} |
| {Anumalasetty Akshaya} | {Frontend journey and UX} |
| {Sahasra Malleshwaram} | {Financial engine and product matching} |
| {Gracy Veronica} | {AI assistant and Claims Trust Test} |

## AI usage declaration

- The optional Ask Bimu assistant uses Gemini with a grounded local fallback. Gemini is **not** used to calculate cover, decide eligibility or create premium quotes.
- {List every AI tool used while building, for example Gemini, GitHub Copilot, Claude, and what for.}
- Application code was written for this hackathon and not copied from past projects or other teams.

## Third-party code and licences

React and React Router DOM (MIT), Vite (MIT), Tailwind CSS (MIT), Lucide React (ISC), `@supabase/supabase-js` (MIT).

## Further documentation

- [Project contract](docs/01-project-contract.md)
- [Database and API contract](docs/02-database-and-api-contract.md)
- [Frontend screen map](docs/03-frontend-screen-map.md)
- [Product data and calculation rules](docs/04-product-data-and-calculation-rules.md)
- [AI and document-check contract](docs/05-ai-and-document-check-contract.md)
- [Integration and test checklist](docs/06-integration-and-test-checklist.md)