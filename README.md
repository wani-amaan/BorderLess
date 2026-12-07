# BorderLess

BorderLess is an open-source global currency converter, 3D geospatial atlas, macroeconomic explorer, and correlation dashboard built with Next.js, TypeScript, Tailwind CSS, and Supabase. No user account or login wall is required.

## Features

- **Converter & 3D Earth (Converter & Globe)**
  - Arbitrary-precision conversion across 160+ world currencies powered by decimal.js.
  - Interactive 3D globe (globe.gl / Three.js) with automatic and manual 2D SVG map fallback (176 Natural Earth countries).
  - Historical FX charts (30D, 90D, 180D, 1Y) with period high, low, percentage change, and daily volatility stats.
  - Slide-out **Country Info Drawer** showing live inflation, GDP, GDP per capita, population, and 10-year macro sparklines.
- **3D Leaders & Central Banks Atlas (Leaders & Banks)**
  - Click any country on the globe/map or search by name/ISO3 to inspect its Head of State, Head of Government, Central Bank, and live USD exchange rate via Wikidata SPARQL.
  - Jump directly from any country's HUD card into the currency converter.
- **Side-by-Side Country Comparison (Compare Countries)**
  - Compare 2 to 3 countries across live currency rates vs USD and normalized World Bank macroeconomic indicators.
- **Currency Return Correlations (Correlations)**
  - Computes Pearson correlation () on aligned daily percentage returns (>= 15 overlapping trading days) across ECB reference currencies (30D, 90D, 1Y).
  - Interactive SVG relationship network and color-coded correlation matrix with one-click drilldown into the pair converter/chart.
- **Rate-Limited Macro Explainer (Ask AI)**
  - Context-aware slide-out drawer grounded in your active tab and currency pair.
  - Supports **Google Gemini** (gemini-3.5-flash-lite) with optional **Groq** and **OpenRouter** (openrouter/free) fallbacks, enforced by a per-IP SHA-256 hourly rate limit (10 requests/hour).

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, Lucide Icons, Recharts
- **3D & Geospatial:** globe.gl, 	hree, Natural Earth 110m GeoJSON
- **Precision & Validation:** decimal.js, zod, TanStack React Query
- **Database & Caching:** Supabase (PostgreSQL + Row Level Security)
- **Testing:** Vitest (unit & integration), Playwright (Chromium desktop + mobile E2E)

## API Endpoints

| Endpoint | Purpose | Cache / Rate Limit |
| --- | --- | --- |
| GET /api/health | Service readiness & configured dependency flags | Dynamic |
| GET /api/fx/rates?base=USD | Spot FX rates across 160+ currencies | 1 hour (cached_fx_rates) |
| GET /api/fx/history?from=USD&to=INR&days=30 | Historical ECB series + stats | 12 hours (cached_fx_history) |
| GET /api/fx/correlations?base=USD&days=90 | Daily-return Pearson correlations & matrix | Computed from cached/live ECB series |
| GET /api/country/[iso3] | Country profile, flag & 10y World Bank macro data | 7 days (cached_countries) |
| GET /api/country/[iso3]/governance | Head of State, Head of Government & Central Bank | 7 days (cached_countries) |
| POST /api/ai | Context-grounded educational macro Q&A | 10 req/hour per hashed IP (i_rate_limits) |

## Data Sources & Transparency

- **Spot FX:** [ExchangeRate-API (Open)](https://open.er-api.com/) with [@fawazahmed0/currency-api](https://github.com/fawazahmed0/exchange-api) fallback.
- **Historical FX & Correlations:** [Frankfurter (ECB reference rates)](https://www.frankfurter.app/). Currencies outside ECB reporting (for example AED or SAR) explicitly report historical charts/correlations as unsupported rather than fabricating series. Correlations show historical co-movement only, not causation.
- **Macro Indicators & Geography:** [World Bank Open Data API](https://datahelpdesk.worldbank.org/knowledgebase/topics/125589-developer-information), world-countries, lagcdn.com, and Natural Earth 110m borders.
- **Governance:** [Wikidata SPARQL](https://query.wikidata.org/) properties P35 (Head of State), P6 (Head of Government), and P1304 (Central Bank).
- Every API response carries provenance metadata (source, observation_date, and reshness_status).

---

## Fork & Local Installation Guide

### Prerequisites

- **Node.js 22+** and **npm**
- A free [Supabase](https://supabase.com/) project (for caching and rate limiting)
- A free [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key (optional if you only want FX, globe, macro, and correlation features)

### 1. Fork & Clone

```bash
git clone https://github.com/wani-amaan/BorderLess.git
cd BorderLess
npm install
```

### 2. Provision Supabase Tables

1. Create a free project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** in your Supabase dashboard, paste the contents of scripts/supabase-schema.sql, and run it. This creates the 4 RLS-protected tables (cached_fx_rates, cached_fx_history, cached_countries, i_rate_limits).
3. Copy your **Project URL** (https://<project-ref>.supabase.co) and **Secret / Service Role Key** from **Project Settings → API Keys**.

### 3. Configure Environment Variables

Copy .env.example to .env.local and fill in your credentials (never commit .env.local):

```bash
cp .env.example .env.local
```

```env
# Required for persistent API caching and rate limiting
SUPABASE_URL="https://your-project-ref.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-secret-or-service-role-key"

# Required for Ask AI (Gemini primary; Groq and OpenRouter are optional fallbacks)
GEMINI_API_KEY="your-gemini-api-key"
GROQ_API_KEY=""
OPENROUTER_API_KEY=""

# Random 32+ character hex string used to hash IPs for rate limiting
IP_HASH_SALT="replace-with-a-random-64-char-hex-string"
```

Generate a random IP_HASH_SALT locally:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Run Locally

```bash
# Development server (http://localhost:3000)
npm run dev

# Production build & start
npm run build
npm run start
```

### 5. Run Verification & Tests

```bash
npx tsc --noEmit
npm run lint
npx vitest run
npx playwright install chromium
npx playwright test
```

## License

MIT License — see [LICENSE](LICENSE).
