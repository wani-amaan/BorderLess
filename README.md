# BorderLess

[![Live App](https://img.shields.io/badge/Live%20Demo-borderless--liart.vercel.app-0F4C5C?style=flat-square&logo=vercel&logoColor=white)](https://borderless-liart.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-111827?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-0F4C5C?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-1D4ED8?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-0EA5E9?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20Cache-15803D?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vitest](https://img.shields.io/badge/Vitest-Unit%20%26%20API-65A30D?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-15803D?style=flat-square&logo=playwright&logoColor=white)](https://playwright.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-B45309?style=flat-square)](LICENSE)

BorderLess is an open-source global FX converter, 3D/2D geospatial atlas, macroeconomic explorer, governance directory, and correlation dashboard built with Next.js, TypeScript, Tailwind CSS, and Supabase. No user account or login wall is required.

## Key Capabilities & Views

- **Converter & 3D Earth (`Converter & Globe`)**
  - Arbitrary-precision currency conversion across 160+ world currencies powered by `decimal.js`.
  - Interactive 3D globe (`globe.gl` / Three.js) with synced 2D SVG map fallback covering 237 unique ISO3 territories (`Natural Earth 50m` + `Survey of India` boundary), direct zoom/reset controls, and zero-rebuild color updates.
  - Historical ECB FX charts (`30D`, `90D`, `180D`, `365D`) displaying period high, low, percentage change, and daily volatility.
  - Slide-out **Country Info Drawer** displaying live GDP, GDP per capita, CPI inflation, population, and 10-year macro bar charts.
- **3D Leaders & Central Banks Atlas (`Leaders & Banks`)**
  - Click any country on the 3D globe/2D map or search by name/ISO3 to inspect its Head of State, Head of Government, Central Bank, verified official office/bank websites, and live USD exchange rate.
  - Jump directly from any country HUD card into the currency converter.
- **Side-by-Side Country Comparison (`Compare Countries`)**
  - Compare 2 to 3 countries across live FX rates vs USD and normalized World Bank / IMF macroeconomic metrics.
- **Currency Return Correlations (`Correlations`)**
  - Computes Pearson correlation (`r`) on aligned daily percentage returns (`>= 15` overlapping trading days) across ECB reference currencies (`30D`, `90D`, `1Y`).
  - Interactive SVG relationship network and color-coded correlation matrix with one-click drilldown into the pair converter/chart.
- **Powers, Blocs & Global Institutions (`Powers & Blocs`)**
  - **Major Powers:** Live USD FX, macro indicators, governance leadership, and verified direct portals for **India** (RBI, RBI DBIE, PM India, Ministry of Finance, MoSPI), **United States** (Federal Reserve, FRED, U.S. Treasury Fiscal Data, White House, BEA), **European Union** (ECB, ECB Data Portal, Eurostat), **China** (PBOC, State Council, NBS), **United Kingdom** (Bank of England, ONS), **Japan** (Bank of Japan, e-Stat), **Germany** (Bundesbank, Destatis), **France** (Banque de France, INSEE), and **Brazil** (Banco Central do Brasil, IBGE).
  - **Regional & Geopolitical Blocs:** **EU** (with live World Bank `EUU` aggregate macro + EUR rate), **ASEAN**, **BRICS+**, **G7**, **G20**, **Quad**, and **African Union (AU)** with interactive member currency converters, member country macro drawers, and official secretariat/data portals.
  - **Global Institutions:** Direct mandate summaries and official portals for the **United Nations (UN)**, **International Court of Justice (ICJ)**, **International Monetary Fund (IMF)**, **World Bank Group**, **Bank for International Settlements (BIS)**, and **World Trade Organization (WTO)**.

## Project Structure

~~~text
BorderLess/
├── app/
│   ├── api/
│   │   ├── country/[iso3]/
│   │   │   ├── route.ts                    → Country & EUU macro profile endpoint (World Bank + IMF)
│   │   │   └── governance/route.ts         → Leaders, central bank & official portal links
│   │   ├── fx/
│   │   │   ├── rates/route.ts              → Live spot FX rates (Open ER → Fawaz → ECB)
│   │   │   ├── history/route.ts            → Historical ECB time series & volatility stats
│   │   │   └── correlations/route.ts       → Daily-return Pearson correlation matrix
│   │   ├── institutions/route.ts           → Powers, Regional Blocs & Global Institutions hub
│   │   └── health/route.ts                 → Service readiness & dependency check
│   ├── globals.css                         → Warm editorial Tailwind v4 theme tokens
│   ├── layout.tsx                          → Fonts (Newsreader, Plus Jakarta Sans, IBM Plex Mono)
│   └── page.tsx                            → 5-tab application shell & CountryDrawer host
├── components/
│   ├── compare/CountryCompareView.tsx      → 2-3 country side-by-side FX & macro comparison
│   ├── converter/
│   │   ├── ConverterCard.tsx               → Arbitrary-precision FX calculator & pair panel
│   │   ├── CountryDrawer.tsx               → Slide-over 10-year macro chart & profile drawer
│   │   ├── CurrencySelect.tsx              → Searchable 160+ currency selector
│   │   └── HistoryChart.tsx                → Recharts FX history & stats view
│   ├── correlations/CorrelationsView.tsx   → Interactive SVG FX network & correlation heatmap
│   ├── globe/
│   │   ├── EarthCanvas.tsx                 → Interactive 3D globe.gl / Three.js Earth canvas
│   │   ├── FlatMapFallback.tsx             → Controlled 2D SVG atlas with Survey of India layering
│   │   └── GlobeWorkspace.tsx              → Unified 3D/2D map switcher, search & zoom controls
│   ├── institutions/PowersBlocsView.tsx    → Major Powers, Regional Blocs & UN/ICJ hub
│   ├── layout/TopNav.tsx                   → Sticky 5-tab top navigation bar
│   ├── leaders/GovernanceHudCard.tsx       → Country governance & verified official links HUD
│   └── providers/QueryProvider.tsx         → TanStack React Query provider
├── lib/
│   ├── adapters/
│   │   ├── countryMacro.ts                 → World Bank + IMF DataMapper + REST Countries
│   │   ├── frankfurter.ts                  → ECB historical FX series adapter
│   │   ├── fxRates.ts                      → Multi-tier spot FX adapter
│   │   └── wikidata.ts                     → Wikidata SPARQL + Official Directory + Wikipedia REST
│   ├── data/
│   │   ├── geoCurrency.ts                  → Country/currency metadata & number formatters
│   │   └── officialSources.ts              → Curated RBI/Fed/ECB/UN/ICJ/bloc official portals
│   ├── db/supabase.ts                      → Optional server-side Supabase cache client
│   ├── hooks/
│   │   ├── useBorderlessApi.ts             → Typed React Query hooks for all endpoints
│   │   └── useLocalPrefs.ts                → Local UI preference persistence
│   ├── math/
│   │   ├── correlation.ts                  → Daily-return alignment & Pearson r math
│   │   └── fx.ts                           → Arbitrary-precision decimal.js FX calculations
│   └── schemas.ts                          → Zod schemas for request & API response validation
├── public/data/
│   ├── countries.geojson                   → 237 normalized countries (NE 50m + Survey of India)
│   └── country-meta.json                   → Deduplicated 237 country centroids & currency codes
├── scripts/
│   ├── fetch-geojson.mjs                   → GeoJSON builder, ring winding normalizer & SOI merger
│   ├── build-country-meta.mjs              → Country metadata index generator
│   └── supabase-schema.sql                 → PostgreSQL cache tables & RLS policy setup
└── tests/
    ├── unit/                               → FX math & correlation unit tests
    ├── integration/                        → API route, fallback & schema contract tests
    └── e2e/                                → Chromium Playwright tests across all 5 tabs
~~~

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
| `GET /api/fx/rates?base=USD` | Live spot FX rates across 160+ currencies with multi-source fallback | 1 hour (`cached_fx_rates`) |
| `GET /api/fx/history?from=USD&to=INR&days=30` | Historical ECB series + period high/low/volatility stats | 12 hours (`cached_fx_history`) |
| `GET /api/fx/correlations?base=USD&days=90` | Daily-return Pearson correlations & matrix | Computed from cached/live ECB series |
| `GET /api/country/[iso3]` | Country (or `EUU`) profile, flag & 10-year macro indicators | 7 days (`cached_countries`) |
| `GET /api/country/[iso3]/governance` | Head of State, Head of Government, Central Bank & official URLs | 7 days (`cached_countries`) |
| `GET /api/institutions` | Live macro, FX, leadership & official portals for Powers, Blocs & Global Bodies | 10 min in-memory cache |

## Multi-Source Data Architecture & Attribution

Every API response includes provenance metadata (`source`, `observation_date`, and `freshness_status`) and preserves authoritative primary sources with resilient public fallbacks whenever an upstream endpoint omits data or times out:

- **Spot FX:** [ExchangeRate-API (Open)](https://open.er-api.com/) → fallback [@fawazahmed0/currency-api](https://github.com/fawazahmed0/exchange-api) (jsDelivr & Cloudflare Pages) → sovereign fallback [Frankfurter (ECB)](https://www.frankfurter.app/).
- **Historical FX & Correlations:** [Frankfurter (ECB reference rates)](https://www.frankfurter.app/). Non-ECB currencies explicitly report historical charts/correlations as unsupported rather than fabricating series. Correlations measure historical co-movement only, not causation.
- **Macro Indicators:** [World Bank Open Data API](https://datahelpdesk.worldbank.org/knowledgebase/topics/125589-developer-information) as primary source, with automatic per-indicator fallback to the [IMF DataMapper API](https://www.imf.org/external/datamapper/api/v1/) (`NGDPD`, `NGDPDPC`, `PCPIPCH`, `LP`) whenever World Bank returns `null` or unavailable.
- **Country Metadata:** `world-countries` dataset with fallback to [REST Countries v3.1](https://restcountries.com/) and World Bank Country Metadata, plus `flagcdn.com` flags.
- **Governance & Official Portals:** [Wikidata SPARQL](https://query.wikidata.org/) (`P35`, `P6`, `P1304`, `P1906`, `P1313`, `P856`) enriched by BorderLess's curated **Official Institutional Directory** (`lib/data/officialSources.ts`) and Wikipedia REST summary fallback.
- **Geospatial Boundaries:** Natural Earth 50m combined with the official Survey of India external boundary (`india-soi.geojson`) via [DataMeet Community Maps](https://github.com/datameet/maps) (CC BY 2.5 India / CC BY 4.0). `scripts/fetch-geojson.mjs` deduplicates territories (`237` unique ISO3 features) and normalizes polygon ring winding (`signedArea < 0` outer rings, `> 0` holes) so 3D ConicPolygon meshes and 2D SVG paths render cleanly without polar or ocean inversion.

---

## Fork & Local Installation Guide

### Prerequisites

- **Node.js 22+** and **npm**
- A free [Supabase](https://supabase.com/) project (optional locally; enables persistent caching)

### 1. Fork & Clone

~~~bash
git clone https://github.com/wani-amaan/BorderLess.git
cd BorderLess
npm install
~~~

### 2. Provision Supabase Tables

1. Create a free project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** in your Supabase dashboard, paste the contents of `scripts/supabase-schema.sql`, and run it.
3. Copy your **Project URL** (`https://<project-ref>.supabase.co`) and **Secret / Service Role Key** from **Project Settings → API Keys**.

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local`):

~~~bash
cp .env.example .env.local
~~~

~~~env
SUPABASE_URL="https://your-project-ref.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-secret-or-service-role-key"
~~~

No extra API keys are required for the live multi-source financial, macro, governance, and institutional endpoints.

### 4. Regenerate Map GeoJSON (Optional)

If you modify boundary processing in `scripts/fetch-geojson.mjs`:

~~~bash
node scripts/fetch-geojson.mjs
~~~

### 5. Run Locally

~~~bash
npm run dev
~~~

### 6. Run Verification & Tests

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
