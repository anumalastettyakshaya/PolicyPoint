# PolicyPlan — Intelligent Life Insurance Needs Finder & Digital Advisory Platform (BFSI-02)

## Frontend Setup Instructions (Member B — `feature/frontend-journey`)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Set `VITE_API_BASE_URL` to your running Express/Supabase API URL (default: `http://localhost:5000/api`).
3. **Run local development server:**
   ```bash
   npm run dev
   ```
4. **Build production bundle:**
   ```bash
   npm run build
   ```

## Git Branch & PR Workflow
- Work on `feature/frontend-journey` (do not push directly to `main`).
- Coordinate contract updates via `docs/01-project-contract.md` and `docs/status.md`.

## Member D AI Assistant & Claims Trust Test (`agent`)
- **Backend AI routes:** `GET /api/ai/status` and `POST /api/ai/chat` in `server/index.js` (optional `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-3.1-flash-lite` in `.env` server-side only; works locally without a key via grounded fallback).
- **Run API + Frontend together:** `npm run dev:all` (or `npm run dev:api` and `npm run dev` separately).
- **Run all automated tests:** `npm test` (runs Member C engine tests and Member D AI/route/OCR/E2E tests).
- See [AI and document-check contract](./docs/05-ai-and-document-check-contract.md) and [Integration and test checklist](./docs/06-integration-and-test-checklist.md).
