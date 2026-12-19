# AbhayaBhima (PolicyPoint)

> **Live demo:** [policypoint-omega.vercel.app](https://policypoint-omega.vercel.app/)

![PolicyPoint platform workflow and feature overview](docs/images/policypoint-overview.jpeg)

*The overview graphic is illustrative. Product, customer, and advisor examples in this project use synthetic sample data; advisor licensing and live availability are not verified by this demo.*

AbhayaBhima helps people understand their life-insurance needs, explore fictional sample products, compare estimated costs, and connect with an advisor. The platform combines a responsive React journey, transparent deterministic financial calculations, Supabase-backed account and booking services, and optional AI assistance.

> **Important:** Product and customer datasets supplied with this project are synthetic. Calculations and recommendations are educational estimates, not an insurance offer, underwriting decision, or financial advice.

## Contents

- [Product journey](#product-journey)
- [Platform architecture](#platform-architecture)
- [Ask Bimu chatbot workflow](#ask-bimu-chatbot-workflow)
- [Features by team area](#features-by-team-area)
- [Data, privacy, and trust](#data-privacy-and-trust)
- [Technology](#technology)
- [Getting started](#getting-started)
- [API overview](#api-overview)
- [Project structure](#project-structure)
- [Tests and build](#tests-and-build)
- [Limitations](#limitations)

## Product journey

The customer experience is organized as a four-stage journey:

1. **Assess needs — `/assess`**
   Collect a customer's financial and household details, validate the inputs, and calculate the protection requirement.
2. **Understand coverage — `/coverage`**
   Show a transparent Human Life Value (HLV) estimate, Needs Approach breakdown, existing cover, and protection gap.
3. **Explore plans — `/explore`, `/recommendations`, `/plans/:productId`**
   Browse and compare the sample catalogue, understand why a plan matches, and explore supported cover, term, and premium options.
4. **Talk to an advisor — `/advisors`**
   Browse advisors, select an available consultation slot, and manage the booking through the booking flow.

Additional tools include account access (`/auth`), the Protection Passport, life-event simulations (`/life-events`), the Claims Trust Test (`/claims-check`), and the Ask Bimu assistant.

## Platform architecture

The diagram shows the main runtime components and how requests and data move through the application.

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

The financial engine is deterministic and uses supplied product and rate data. Gemini is optional and is not the source of personalized calculations, product rates, or policy terms. The Claims Trust Test processes documents locally in the browser; it is a consistency aid and does not decide claim eligibility or settlement.

## Ask Bimu chatbot workflow

This workflow is part of the full platform README because Ask Bimu is one component of the customer journey.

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

Ask Bimu keeps recent conversation context for follow-up questions, uses selective retrieval for product claims, and relies on the existing engine for assessment results. It supports browser speech input and native speech output where the browser and installed device voices allow it. Its suggested-question section can be collapsed independently of the assistant drawer.

## Features by team area

The repository's project status and integration documents group the work into four contributor areas:

### Member A — Backend, data, and account services

- Supabase schema, migrations, authentication, and Row Level Security policies.
- Consent-aware profile persistence and profile endpoints.
- Product and advisor data access.
- Advisor-slot and booking APIs, including booking feedback.
- Private storage integration for policy-document records where enabled and consented.

### Member B — Frontend journey and user experience

- Responsive React/Vite application and route-based navigation.
- Assessment form and validation, coverage results, and visual breakdowns.
- Product catalogue, recommendations, comparison, and premium/tenure exploration controls.
- Beginner and experienced explanation modes.
- Advisor directory, slot selection, and booking screens.
- Life-events screen and shared application journey state.

### Member C — Financial engine and product matching

- HLV and Needs Approach calculations and protection-gap analysis.
- Rule-based matching across Term, Whole Life, Endowment, and ULIP categories.
- Eligibility checks and explainable recommendation reasons.
- Rate-table-backed quote and slider exploration; unsupported rate combinations are reported as unavailable rather than interpolated.
- Life-event simulation using the same calculation engine.

### Member D — AI assistant and Claims Trust Test

- Ask Bimu's optional Gemini integration, local knowledge-base retrieval, follow-up context, evidence validation, and grounded fallback behavior.
- Multilingual text responses and browser-based voice controls.
- Claims Trust document text extraction/OCR and field comparison with confidence warnings and practical next steps.
- AI, route, OCR, and end-to-end tests.

## Data, privacy, and trust

- **Synthetic examples:** The supplied pack includes 14 products, 5 riders, 4 ULIP funds, 200 synthetic customer profiles, 371 goals, 15 advisors, and 2,201 historical consultation slots. These examples are fictional.
- **Transparent calculations:** HLV and Needs results expose their components and assumptions. The Needs Approach is the default required-cover basis; HLV is shown as a cross-check.
- **No invented pricing:** Premiums are returned only for valid combinations in the official supplied rate data. The system does not interpolate missing rates.
- **Recommendation limits:** Product matching is deterministic and rule-based. Scores are explainable demo heuristics, not actuarial advice.
- **Consent and access controls:** Profile persistence is consent-aware. Supabase Row Level Security scopes private profile data to the authenticated user.
- **AI boundary:** Gemini is optional. When enabled, relevant questions, selected evidence, and allow-listed calculation values may be sent to Google's Gemini API. Keep the key server-side and do not test with real customer records or policy documents.
- **Claims boundary:** Local document comparison identifies possible mismatches; OCR can be wrong, so users must check the original document. The tool does not approve or predict claims.
- **Voice boundary:** Browser speech recognition and speech voices depend on the browser, permissions, operating system, and installed language support. Typing remains available if speech input is unavailable.

## Technology

- **Frontend:** React 18, Vite, Tailwind CSS, React Router
- **API:** Node.js and Express
- **Data and account services:** Supabase Auth, PostgreSQL, Storage, and Row Level Security
- **Financial calculations:** Local JavaScript engine using the supplied synthetic product and rate datasets
- **AI:** Optional server-side Google Gemini API with selective local retrieval and validation
- **Document checking:** Browser-side PDF text extraction and OCR
- **Testing:** Node.js built-in test runner

## Getting started

### Prerequisites

- Node.js (v18 or newer recommended by the project README)
- npm
- Supabase project credentials for account, profile, and booking integrations
- Gemini API key only if Gemini-generated responses are required

### Install and configure

```bash
npm install
```

Copy `.env.example` to `.env`. On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Set the values appropriate for the environment:

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Express API origin, typically `http://localhost:5000/api` |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Public/anon Supabase key used by the frontend |
| `GEMINI_API_KEY` | Optional Gemini key; **server-side only**, never prefix it with `VITE_` |
| `GEMINI_MODEL` | Optional primary Gemini model; defaults to `gemini-3.1-flash-lite` |

For database setup, apply the migrations and follow the seed instructions in [`docs/database-setup.md`](https://github.com/anumalastettyakshaya/PolicyPoint/blob/main/docs/database-setup.md). Never expose a Supabase service-role key to the browser.

### Run the application

Start the API and frontend together:

```bash
npm run dev:all
```

Alternatively, run the API and frontend in separate terminals:

```bash
npm run dev:api
npm run dev
```

The frontend is served by Vite. The API defaults to `http://localhost:5000`; its health endpoint is `/api/health`.

## API overview

The Express API is mounted under `/api`. Main endpoint groups include:

| Area | Routes |
| --- | --- |
| Health | `GET /api/health` |
| Authentication | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` |
| Profiles | `POST /api/profiles`, `GET /api/profiles/:userId`, `DELETE /api/profiles/:userId` |
| Product data | `GET /api/products` |
| Advisors and bookings | `/api/advisors`, `/api/bookings` |
| Financial engine | `/api/engine/catalogue`, `/api/engine/evaluate`, `/api/engine/quote`, `/api/engine/simulate-event`, `/api/engine/slider-config`, `/api/engine/validate` |
| AI assistant | `GET /api/ai/status`, `POST /api/ai/chat` |

Claims document text extraction and OCR are performed by the browser-side document-check flow rather than uploading policy files to an AI service.

## Project structure

```text
src/
  ai/                 Chat intent, context, Gemini service, and knowledge base
  components/         Shared UI, chatbot, profile, and document-check components
  context/            Shared customer journey state
  data/               Supplied and transformed sample datasets
  document/           Local document extraction, comparison, and report building
  engine/             Deterministic HLV, Needs, pricing, and recommendation logic
  pages/              Route-level screens
  services/           API adapters and client services
server/
  index.js            Express application and route registration
  routes/             Auth, profile, booking, product, and engine endpoints
supabase/
  migrations/         Database schema and policy migrations
docs/                 Project, API, calculation, AI, and integration contracts
```

## Tests and build

Run the automated test suite:

```bash
npm test
```

Create a production frontend bundle:

```bash
npm run build
```

The suite covers the financial engine, API contracts, chatbot routing and evidence behavior, document comparison/OCR handling, and end-to-end scenarios.

For a manual profile-persistence check, sign in at `/auth`, edit and save personal details in the Protection Passport, refresh, and confirm the saved values remain available. Also verify the JSON, Markdown, and PDF export actions.

## AI usage declaration

- The application has an optional Gemini-backed assistant with a grounded local fallback. Gemini is not used to calculate coverage, determine eligibility, or invent premium quotes.
- The project documentation records Gemini assistance for React/Supabase integration guidance and Protection Passport refactoring. GitHub Copilot was also used to prepare this README.

## Third-party code and licences

Core open-source libraries include React and React Router DOM (MIT), Vite (MIT), Tailwind CSS (MIT), Lucide React (ISC), and `@supabase/supabase-js` (MIT).

The project README records that application code was written for this hackathon and was not copied from past projects, hackathons, or other teams.

## Limitations

- All sample policies and customer data are fictional; this is a demonstration and educational tool.
- The engine's assumptions and recommendation weights are transparent demo rules, not insurer underwriting or actuarial advice.
- OCR is English-focused and may misread low-quality scans, handwriting, or non-English documents.
- Missing rate-table combinations remain unavailable; the app does not estimate a price from a nearby rate.
- Gemini output depends on server configuration and network availability. Grounded/local fallbacks are used when possible.
- Speech features depend on browser support and installed system voices; Telugu speech is not guaranteed on devices without a Telugu voice.
- A passed demonstration does not guarantee that a user's insurance application will be accepted or that a claim will be paid.
- The Protection Passport currently focuses on Person Details; health, lifestyle, and insurer-grant sections are outside its current scope.
- Profile changes require an authenticated Supabase user to sync to the database. Without authentication, changes remain in the browser's session storage.

## Further documentation

- [Project contract](https://github.com/anumalastettyakshaya/PolicyPoint/blob/main/docs/01-project-contract.md)
- [Database and API contract](https://github.com/anumalastettyakshaya/PolicyPoint/blob/main/docs/02-database-and-api-contract.md)
- [Frontend screen map](https://github.com/anumalastettyakshaya/PolicyPoint/blob/main/docs/03-frontend-screen-map.md)
- [Product data and calculation rules](https://github.com/anumalastettyakshaya/PolicyPoint/blob/main/docs/04-product-data-and-calculation-rules.md)
- [AI and document-check contract](https://github.com/anumalastettyakshaya/PolicyPoint/blob/main/docs/05-ai-and-document-check-contract.md)
- [Integration and test checklist](https://github.com/anumalastettyakshaya/PolicyPoint/blob/main/docs/06-integration-and-test-checklist.md)
