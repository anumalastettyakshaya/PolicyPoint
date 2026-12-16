# 02 — Database & API Contract (`feature/backend-database`)
**Owner:** Member A

## 1. PostgreSQL Tables & Row Level Security (RLS)
All tables live in the `public` schema with RLS enabled (`supabase/migrations/001_init_policyplan_schema.sql`):

| Table | Purpose | RLS Policy |
| :--- | :--- | :--- |
| `user_profiles` | Consented customer financial assessment records (`save_consent = TRUE` enforced via DB constraint) | Owner-only (`auth.uid() = user_id`) for `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `user_profile_goals` | Linked future financial goals (`profile_id` FK) | Owner-only via parent `user_profiles.user_id = auth.uid()` |
| `products` | Official 14 insurance products (`products.json`) | Public `SELECT`; service-role write only |
| `advisors` | Official 15 advisors (`advisors.csv`) | Public `SELECT`; service-role write only |
| `advisor_slots` | Official 2,201 consultation slots (`advisor_slots.csv`) | Public `SELECT`; mutated atomically via `book_advisor_slot` RPC |
| `bookings` | Confirmed consultation appointments (`slot_id` UNIQUE constraint + row lock) | Users `SELECT` own bookings (`auth.uid() = user_id`) |
| `consultation_feedback` | Verified reviews linked to `booking_reference` FK | Public `SELECT`; insert requires valid `booking_reference` |
| `claims_document_records` | Metadata pointers for private Storage uploads (`policy-documents-private` bucket) | Owner-only (`auth.uid() = user_id`) |

## 2. REST API Endpoints (`http://localhost:5000/api`)
- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`
- `POST /api/profiles`, `GET /api/profiles/:userId`, `DELETE /api/profiles/:userId`
- `GET /api/advisors`, `GET /api/advisors/:advisorId/slots`
- `POST /api/bookings`, `GET /api/bookings/user/:userId`, `POST /api/bookings/feedback`
- `GET /api/products`
