# 01 — PolicyPlan Shared Project Contract (BFSI-02)
**Owner:** Member B (`feature/frontend-journey`)

## 1. Agreed Technology Stack
- **Frontend:** React.js + Vite + Tailwind CSS
- **Backend:** Node.js + Express.js
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Supabase Storage, Row Level Security (RLS)
- **AI / RAG:** Gemini API (Member D)

## 2. Canonical Shared Field Names (Frontend ↔ Backend ↔ Engine)
### Assessment Input Payload (`POST /api/engine/evaluate` & `POST /api/profiles`)
- `age` (number, 18–75)
- `gender` (`"Male"` | `"Female"`)
- `smoker` (boolean)
- `annualIncome` (number, INR)
- `monthlyExpenses` (number, INR)
- `dependantsCount` (integer >= 0)
- `existingLifeCover` (number, INR — life insurance only)
- `outstandingLoans` (number, INR)
- `usableSavings` (number, INR)
- `desiredTenure` (integer, years)
- `affordableMonthlyPremium` (number, INR)
- `paymentFrequency` (`"Annual"` | `"Half-Yearly"` | `"Quarterly"` | `"Monthly"`)
- `goals` (`Array<{ goalName: string, targetAmount: number, targetYears: number }>`)
- `saveConsent` (boolean — `false` means session-only, do not persist to Supabase)
