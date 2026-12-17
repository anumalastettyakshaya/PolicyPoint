# Database & Backend Setup Guide (Member A — `feature/backend-database`)

1. Open Supabase Dashboard → **SQL Editor** and run `supabase/migrations/001_init_policyplan_schema.sql` and `supabase/migrations/002_private_storage_bucket.sql`.
2. Run `npm install @supabase/supabase-js express cors dotenv`.
3. Copy `.env.example` to `.env` and fill in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `OFFICIAL_DATA_DIR`.
4. Seed the official dataset: `node server/scripts/seedOfficialData.js`.
5. Start the Express server: `node server/index.js` (verify at `http://localhost:5000/api/health`).
