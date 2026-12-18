# AbhayaBima

## What It Does & The Problem It Solves
AbhayaBima helps users evaluate their insurance needs, explore and compare plans, simulate life events, and manage a portable **Protection Passport** containing their personal details—all in one place backed by Supabase. It addresses the fragmentation and lack of transparency users face when comparing policies and keeping personal details consistent across providers.

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Set `VITE_API_BASE_URL` to your running Express/Supabase API URL (default: `http://localhost:5000/api`), plus `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for browser access.
   Configure server-only `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` for Express database operations. Never expose the service-role key through a `VITE_*` variable or commit its value.
3. **Run the API and frontend together** (the API is required for Gemini chat):
   ```bash
   npm run dev
   ```
   `npm run dev:all` is an alias. To run only the frontend use `npm run dev:web`; to run the API separately use `npm run dev:api`. The assessment API is mounted at `/api/engine`; the client appends `/api` when a configured API origin omits it.
4. **Build production bundle:**
   ```bash
   npm run build
   ```
The assessment API is mounted at `/api/engine`; the client appends `/api` when a configured API origin omits it. The app displays an online-services warning when `/api/health` cannot be reached; local coverage calculations remain available.

## Member D AI Assistant & Claims Trust Test (`agent`)
- **Backend AI routes:** `GET /api/ai/status` and `POST /api/ai/chat` in `server/index.js` (optional `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-3.1-flash-lite` in `.env` server-side only; status reports configuration, not whether Google has validated the key).
- **Assessment conversation:** Ask Bimu merges explicitly provided values into the shared assessment form and uses the existing `/api/engine/evaluate` calculator when required answers are valid. Age, gender, tobacco status, income, expenses, and dependant count are required; cover, loans, savings, goals, term, and budget are optional. Blank optional amounts are treated as zero for the estimate and clearly marked as not provided.
- **Multilingual voice:** English, Telugu, Hindi, Tamil, Kannada, Marathi, and Bengali are available. Voice recognition and speech voices depend on the browser and installed language support; the chat remains usable by typing if a voice service is unavailable.
- **Run API + Frontend together:** `npm run dev:all` (or `npm run dev:api` and `npm run dev` separately).
- **Run all automated tests:** `npm test` (runs Member C engine tests and Member D AI/route/OCR/E2E tests).
- See [AI and document-check contract](./docs/05-ai-and-document-check-contract.md) and [Integration and test checklist](./docs/06-integration-and-test-checklist.md).

## Environment Variables & Data Location
The browser Supabase client in `src/lib/supabaseClient.js` reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The Express server reads `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`; the service-role key must remain server-side. `VITE_API_BASE_URL` points the frontend to the Express API.

The remote database is the Supabase PostgreSQL `public.profiles` table, with Row Level Security (RLS) policies scoped to `auth.uid() = id`. Its columns are `id` (uuid, references `auth.users(id)`), `full_name`, `email`, `date_of_birth`, `gender`, `phone`, `city_country`, `residency`, `passport_data` (jsonb), and `updated_at`.

The client-side cache uses browser `sessionStorage` (`abhaya_user`) to store the active user profile locally for quick access.

## Architecture & Main Components
- Frontend: React, Vite, Tailwind CSS, React Router (`src/App.jsx`).
- Backend, authentication, and database: Supabase (`src/lib/supabaseClient.js`, `src/services/authService.js`).
- Pages (`src/pages/`): `LandingPage.jsx`, `AuthPage.jsx`, `ExploreCataloguePage.jsx`, `AssessmentPage.jsx`, `CoverageResultsPage.jsx`, `RecommendationsPage.jsx`, `PlanDetailPage.jsx`, `AdvisorsBookingPage.jsx`, `LifeEventsSimulatorPage.jsx`, and `ClaimsTrustTestPage.jsx`.
- `src/components/layout/Navbar.jsx` — navigation bar and profile modal trigger.
- `src/components/profile/ProtectionPassportModal.jsx` — edit-only personal details modal with JSON, Markdown, and PDF export.
- `src/components/chatbot/PlanChatbotDrawer.jsx` — plan assistant drawer.

## AI Assistant, Claims Trust Test & Multilingual Voice
- Backend AI routes: `GET /api/ai/status` and `POST /api/ai/chat` in `server/index.js`. The app can use an optional server-side `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.1-flash-lite`; without a key it uses a grounded fallback.
- Ask Bimu merges explicitly provided values into the shared assessment form and uses the existing `/api/engine/evaluate` calculator when required answers are valid. Age, gender, tobacco status, income, expenses, and dependant count are required; cover, loans, savings, goals, term, and budget are optional. Blank optional amounts are treated as zero for the estimate and clearly marked as not provided.
- English, Telugu, Hindi, Tamil, Kannada, Marathi, and Bengali are available. Voice recognition and speech voices depend on browser and installed language support; the chat remains usable by typing if a voice service is unavailable.
- See the [AI and document-check contract](./docs/05-ai-and-document-check-contract.md) and [Integration and test checklist](./docs/06-integration-and-test-checklist.md).

## Tests
Run the automated test suite with `npm test` (Member C engine tests and Member D AI, route, OCR, and E2E tests).

For profile persistence, sign in at `/auth` using a Supabase Auth account, edit and save personal details in the Protection Passport modal, refresh and reopen the modal to confirm persistence, and test the JSON, Markdown, and PDF export buttons.

## AI Usage Declaration
- Coding assistants: Gemini was used for React/Supabase integration guidance, refactoring `ProtectionPassportModal`, and drafting this README.
- Models/APIs in the app: optional Gemini-backed AI routes with a grounded fallback, as described above.

## Pre-built Code, Templates, Snippets & Licences
Open-source libraries used in this project include React and React Router DOM (MIT), Vite (MIT), Tailwind CSS (MIT), Lucide React (ISC), and `@supabase/supabase-js` (MIT).

All application code in this repository was written for this hackathon. No application code from past projects, other hackathons, or other teams was copied.

## Limitations & Known Issues
- The Protection Passport modal currently focuses only on Person Details (health, lifestyle, and insurer grant sections are intentionally excluded).
- Syncing to Supabase `public.profiles` requires an authenticated Supabase user (`existingUser.id` matching `auth.uid()`); unauthenticated edits save only locally to `sessionStorage`.
