# BorderLess

Interactive currency converter paired with a 3D Earth, live country context, currency correlations, central banks & leaders atlas, and an optional AI helper — built as a $0/month public web app.

> **Status:** Modules 0-3 complete (`Converter & Globe` 3D Earth + 2D SVG fallback, `Compare Countries`, Supabase cache, and 6 API routes). Features are added incrementally per module.

## Tech Stack

- **Framework:** Next.js (App Router), React, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui
- **Math & Validation:** `decimal.js`, `zod`
- **Visuals:** `globe.gl` / Three.js (+ 2D SVG fallback), Recharts, Lucide icons
- **Cache & Rate Limit:** Supabase PostgreSQL (added in Module 2)
- **Testing:** Vitest + Playwright (Chromium)

## Local Setup

~~~~powershell
npm install
Copy-Item .env.example .env.local
npm run dev
~~~~

Open `http://localhost:3000`.

## Environment Variables

| Variable | Required From | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | Module 2 | Supabase project URL (server-side only) |
| `SUPABASE_SERVICE_ROLE_KEY` | Module 2 | Supabase service role key (server-side only) |
| `GEMINI_API_KEY` | Module 5 | Google Gemini free-tier API key |
| `GROQ_API_KEY` | Module 5 | Groq free-tier fallback API key |
| `OPENROUTER_API_KEY` | Module 5 | OpenRouter `:free` fallback API key |
| `IP_HASH_SALT` | Module 5 | Random server salt for SHA-256 IP rate limiting |

## Data Coverage & Limitations

- **Spot FX:** Planned across 160+ world currencies via free open endpoints.
- **Historical FX & Correlations:** Limited to ~31 European Central Bank (ECB) reference currencies via Frankfurter; non-ECB currencies display spot rates only.
- **Governance & Macro:** Sourced from Wikidata SPARQL and World Bank Open Data with explicit unavailable states when fields are missing.

## Verification

- **Current tests:** 16 tests (9 unit tests + 6 API integration tests + 1 Playwright E2E flow)
- Run checks: `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, `npm run build`
