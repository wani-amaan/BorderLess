# BorderLess

Interactive currency converter paired with a 3D Earth, live country macro profiles, historical FX trends, and country comparisons.

## Tech Stack

- **Framework:** Next.js (App Router), React, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui
- **Math & Validation:** `decimal.js`, `zod`
- **Visuals:** `globe.gl` / Three.js (+ 2D SVG map fallback), Recharts, Lucide icons
- **Cache:** Supabase PostgreSQL
- **Testing:** Vitest + Playwright (Chromium)

## Local Setup

~~~~powershell
npm install
Copy-Item .env.example .env.local
npm run dev
~~~~

Open `http://localhost:3000`.

## Environment Variables

Configure these in `.env.local` (server-side only):

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server secret / service role key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GROQ_API_KEY` | Groq API key |
| `OPENROUTER_API_KEY` | OpenRouter API key |
| `IP_HASH_SALT` | Random server salt for rate limiting |

## Data Sources & Coverage

- **Spot FX (160+ currencies):** Open ExchangeRate-API with `@fawazahmed0/currency-api` fallback.
- **Historical FX (~31 ECB currencies):** Frankfurter; non-ECB currencies display spot rates only.
- **Country & Macro:** `world-countries`, `flagcdn.com`, and World Bank Open Data (latest non-null observation).
- **Governance & Central Banks:** Wikidata SPARQL.

## Verification

~~~~powershell
npx tsc --noEmit
npm run lint
npx vitest run
npx playwright test
npm run build
~~~~
