# Member C hand-off notes (for A and B)

## For Member B (frontend) — nothing to change in your screens
`src/services/engineServiceAdapter.js` was updated; all your components work as written.

- Catalogue now comes from `GET /api/engine/catalogue` (camelCase view-model: `productId`, `productType` = Term/Whole Life/Endowment/ULIP, `summary`, `benefits`, `exclusions`, `minEntryAge`…). The raw `/api/products` rows are snake_case with `"Term Life"`, which your filter would not match.
- `POST /api/engine/evaluate` returns exactly what your pages read: `calculation.{hlvCover, needsCover, recommendedRequiredCover, existingLifeCover, protectionGap, needsBreakdown[{label,amount,type}], assumptions[{key,value}]}` and `recommendations[{productId, productName, productType, matchReason, tradeOffs, exclusions, recommendedSumAssured, recommendedTenure, minSumAssured, maxSumAssured, minTenure, maxTenure, availableRiders[{riderId,riderName,description}]}]`. If nothing fits, `recommendations` is `[]` and `message` explains; `notRecommended[]` lists every rejected product with reasons.
- `POST /api/engine/quote` returns `{available, basePremium, riderPremium, totalPremium, ulipBreakdown{mortalityCharge, fundName,…}}` or `{available:false, reason}`. Whole-life ignores the tenure slider (fixed to age 99/100) and returns the real `tenure`.
- Life events: `{beforeGap, afterGap, …, notes[], afterRecommendations[]}`. The page can show `notes` (assumptions) and the before/after HLV and Needs too.
- Optional extras you may show: `calculation.explanations`, `calculation.goals`, `calculation.hlvCrossCheck`, `recommendations[].scoreBreakdown`, `quote.rateSource` (the rate-table key behind every premium).
- Accuracy tip: the form only asks a dependants *count*. Adding spouse (age, working, income), children's ages and parents' ages would sharpen Needs; the engine already supports it (native `profile` payload).

## For Member A (backend / database)
- **No database is needed by the engine.** It reads `src/data/*.json`. `/api/engine/*` works even without Supabase.
- **Profile fields:** your `user_profiles` columns already match the form (`age, gender, smoker, annual_income, monthly_expenses, dependants_count, existing_life_cover, outstanding_loans, usable_savings, desired_tenure, affordable_monthly_premium, payment_frequency`) and goals (`goal_name, target_amount, target_years`). That is exactly what the engine consumes; nothing else to store. Calculation results should not be stored (they are recomputed).
- **Heads-up — product seeding will fail as written.** In `001_init_policyplan_schema.sql` three `products` columns do not match `products.json`:

  | column | declared | actual JSON value |
  |---|---|---|
  | `riders_allowed` | TEXT | array |
  | `ulip_fund_ids` | TEXT | array |
  | `sa_multiple_of_annual_premium` | NUMERIC(10,2) | object (ULIPs) |

  Suggested fix (new migration, e.g. `003_products_json_columns.sql`):
  ```sql
  ALTER TABLE public.products
    ALTER COLUMN riders_allowed TYPE JSONB USING to_jsonb(riders_allowed),
    ALTER COLUMN ulip_fund_ids TYPE JSONB USING to_jsonb(ulip_fund_ids),
    ALTER COLUMN sa_multiple_of_annual_premium TYPE JSONB USING to_jsonb(sa_multiple_of_annual_premium);
  ```
  (or `DROP`/re-create the table before first seed). Not required for the engine, only for A's `/api/products`.
- `server/index.js` gained two lines (import + `app.use('/api/engine', engineRoutes)`); nothing else of yours was touched.

## Run it
```bash
npm pkg set scripts.test:engine="node --test \"tests/**/*.test.js\""
npm run test:engine                    # 64 tests
npm run dev                            # Vite   (terminal 1)
node server/index.js                   # API    (terminal 2, needs the .env keys only for A's routes)
```
