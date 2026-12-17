# PolicyPlan Project Status Tracker (`docs/status.md`)

| Feature / Deliverable | Owner | Status | Notes |
| :--- | :--- | :--- | :--- |
| React/Vite/Tailwind Frontend Architecture | Member B | Done | Clean modular codebase ready on `feature/frontend-journey` |
| Stage 1: Assessment Form & Validation | Member B | Done | Full validation + Save vs Use-Once consent wired |
| Stage 2: Coverage & Protection Gap Charts | Member B | Done | Renders live outputs from Member C contract |
| Stage 3: Product Catalogue, Comparison & Sliders | Member B | Done | Debounced live rate-table queries; handles unavailable combos |
| Stage 4: Advisor Listing & Slot Booking UI | Member B | Done | Wired to Member A advisor/slot endpoints + verified reviews |
| Beginner / Experienced Modes + P1 Screens | Member B | Done | Life-Event Simulator, Claims Trust Test, Chatbot Drawer built |
| Supabase Schema, Auth, RLS & Booking APIs | Member A | Done | Schema, migrations, RLS, Storage, Auth, Profile save/no-save, and atomic Advisor Booking APIs built on `feature/backend-database` |
| Official Dataset, HLV/Needs & Rate Engine | Member C | Done | Importer, HLV, Needs, protection gap, matcher, premium + ULIP pricing, life-event simulator, `/api/engine/*` routes, 64 tests. See `docs/04-product-data-and-calculation-rules.md` |
| Gemini RAG Chatbot, OCR & E2E Tests | Member D | Not Started | Awaiting Member D (`feature/ai-trust-tools`) |
