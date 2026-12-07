# BorderLess

BorderLess is an open-source global currency converter, 3D geospatial atlas, macroeconomic explorer, and correlation dashboard built with Next.js, TypeScript, Tailwind CSS, and Supabase. No user account or login wall is required.

## Features

- **Converter & 3D Earth (Converter & Globe)**
  - Arbitrary-precision conversion across 160+ world currencies powered by `decimal.js`.
  - Interactive 3D globe (`globe.gl` / Three.js) with automatic and manual 2D SVG map fallback (239 Natural Earth 50m + Survey of India regions).
  - Historical FX charts (30D, 90D, 1Y) with period high, low, percentage change, and daily volatility stats.
  - Slide-out **Country Info Drawer** showing live inflation, GDP, GDP per capita, population, and 10-year macro charts.
- **3D Leaders & Central Banks Atlas (Leaders & Banks)**
  - Click any country on the globe/map or search by name/ISO3 to inspect its Head of State, Head of Government, Central Bank, official office/portal links, and live USD exchange rate via Wikidata SPARQL.
  - Jump directly from any country's HUD card into the currency converter.
- **Side-by-Side Country Comparison (Compare Countries)**
  - Compare 2 to 3 countries across live currency rates vs USD and normalized World Bank macroeconomic indicators.
- **Currency Return Correlations (Correlations)**
  - Computes Pearson correlation (`r`) on aligned daily percentage returns (`>= 15` overlapping trading days) across ECB reference currencies (30D, 90D, 1Y).
  - Interactive SVG relationship network and color-coded correlation matrix with one-click drilldown into the pair converter/chart.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, Newsreader / Plus Jakarta Sans / IBM Plex Mono, Lucide Icons, Recharts
- **3D & Geospatial:** `globe.gl`, `three`, Natural Earth 50m & Survey of India (`india-soi.geojson`) boundaries
- **Precision & Validation:** `decimal.js`, `zod`, TanStack React Query
- **Database & Caching:** Supabase (PostgreSQL + Row Level Security)
- **Testing:** Vitest (unit & integration), Playwright (Chromium E2E)

## API Endpoints

| Endpoint | Purpose | Cache |
| --- | --- | --- |
| `GET /api/health` | Service readiness & configured dependency flags | Dynamic |
| `GET /api/fx/rates?base=USD` | Spot FX rates across 160+ currencies | 1 hour (`cached_fx_rates`) |
| `GET /api/fx/history?from=USD&to=INR&days=30` | Historical ECB series + stats | 12 hours (`cached_fx_history`) |
| `GET /api/fx/correlations?base=USD&days=90` | Daily-return Pearson correlations & matrix | Computed from cached/live ECB series |
| `GET /api/country/[iso3]` | Country profile, flag & 10y World Bank macro data | 7 days (`cached_countries`) |
| `GET /api/country/[iso3]/governance` | Head of State, Head of Government, Central Bank & official links | 7 days (`cached_countries`) |

## Data Sources & Attribution

- **Spot FX:** [ExchangeRate-API (Open)](https://open.er-api.com/) with [@fawazahmed0/currency-api](https://github.com/fawazahmed0/exchange-api) fallback.
- **Historical FX & Correlations:** [Frankfurter (ECB reference rates)](https://www.frankfurter.app/). Currencies outside ECB reporting (for example `AED` or `SAR`) explicitly report historical charts/correlations as unsupported rather than fabricating series. Correlations show historical co-movement only, not causation.
- **Macro Indicators & Geography:** [World Bank Open Data API](https://datahelpdesk.worldbank.org/knowledgebase/topics/125589-developer-information), `world-countries`, `flagcdn.com`, and Natural Earth 50m boundaries.
- **Official India Boundary:** Survey of India external boundary (`india-soi.geojson`) provided via [DataMeet Community Maps](https://github.com/datameet/maps) (CC BY 2.5 India / CC BY 4.0).
- **Governance:** [Wikidata SPARQL](https://query.wikidata.org/) properties `P35` (Head of State), `P6` (Head of Government), `P1304` (Central Bank), `P1906`/`P1313` (Executive Offices), and `P856` (Official Websites).
- Every API response carries provenance metadata (`source`, `observation_date`, and `freshness_status`).

---

## Fork & Local Installation Guide

### Prerequisites

- **Node.js 22+** and **npm**
- A free [Supabase](https://supabase.com/) project (for caching)

### 1. Fork & Clone

~~~bash
git clone https://github.com/wani-amaan/BorderLess.git
cd BorderLess
npm install
~~~

### 2. Provision Supabase Tables

1. Create a free project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** in your Supabase dashboard, paste the contents of `scripts/supabase-schema.sql`, and run it.
3. Copy your **Project URL** (`https://<project-ref>.supabase.co`) and **Secret / Service Role Key** from **Project Settings -> API Keys**.

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local`):

~~~bash
cp .env.example .env.local
~~~

~~~env
SUPABASE_URL="https://your-project-ref.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-secret-or-service-role-key"
~~~

### 4. Run Locally

~~~bash
npm run dev
~~~

### 5. Run Verification & Tests

~~~bash
npx tsc --noEmit
npm run lint
npm run build
npx vitest run
npx playwright install chromium
npx playwright test
~~~

## License

MIT License - see [LICENSE](LICENSE).
