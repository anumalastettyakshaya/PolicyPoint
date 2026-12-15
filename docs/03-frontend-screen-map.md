# 03 — Frontend Screen Map & User Journey (`feature/frontend-journey`)
**Owner:** Member B

| Route | Stage / Priority | Screen Name | Data Source / Teammate Dependency |
| :--- | :--- | :--- | :--- |
| `/` | Entry (P0) | Landing Page | Static overview + entry CTAs |
| `/auth` | Entry (P0/P1) | Login / Signup / Guest Access | Member A (`POST /api/auth/login`, `/signup`) |
| `/explore` | Browse (P0) | Official 14-Product Catalogue | Member C / A (`GET /api/products`) |
| `/assess` | Stage 1 (P0) | Customer Assessment Questionnaire | Member A (`/api/profiles`) + Member C (`/api/engine/evaluate`) |
| `/coverage` | Stage 2 (P0) | HLV, Needs & Protection Gap Charts | Member C (`calculation` object) |
| `/recommendations` | Stage 3 (P0) | Plan Shortlist, Comparison & Sliders | Member C (`POST /api/engine/quote`) |
| `/plans/:productId` | Stage 3 (P0/P1) | Plan Detail (Beginner & Experienced Modes) | Member C (`products.json` fields) |
| `/advisors` | Stage 4 (P0) | Advisor Directory, Slot Picker & Confirmation | Member A (`GET /api/advisors`, `POST /api/bookings`) |
| `/life-events` | Differentiator (P1) | Life-Event Simulator | Member C (`POST /api/engine/simulate-event`) |
| `/claims-check` | Differentiator (P1) | Claims Trust Test | Member D (`POST /api/claims-check/verify`) |
| Drawer | Differentiator (P1) | Grounded Plan-Aware Chatbot | Member D (`POST /api/ai/chat`) |
