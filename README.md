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
