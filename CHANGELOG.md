# Changelog

All notable changes to BorderLess will be documented in this file.

## [0.4.0] - Module 3

### Added
- Dark-mode UI shell (`TopNav`, TanStack `QueryProvider`, dismissible intro strip)
- Interactive 3D Earth (`globe.gl`, `ssr: false`, drag-vs-click guard, curved currency arcs) with automatic/manual 2D SVG map fallback (`FlatMapFallback`)
- `ConverterCard` with 160+ searchable currencies, `decimal.js` precision, `localStorage` recent/favorite pairs, `HistoryChart` (`30D | 90D | 1Y` + honest unavailable notice), and `CountryDrawer` (10-year World Bank charts)
- `Compare Countries` tab for 2–3 countries side by side (table + Recharts bar comparison)
- Playwright E2E test suite (`tests/e2e/module3.spec.ts`)

## [0.3.0] - Module 2

### Added
- `public/data/countries.geojson` (176 normalized Natural Earth 110m countries, `FRA`/`NOR` fixed, 188.2 KB) via `scripts/fetch-geojson.mjs`
- `scripts/supabase-schema.sql` and `lib/db/supabase.ts` server-side cache layer (4 RLS-protected tables)
- Free data adapters (`open.er-api.com` + `fawazahmed0` fallback, Frankfurter ECB history/correlations, `world-countries` + World Bank v2 macro, Wikidata SPARQL governance)
- API routes: `/api/fx/rates`, `/api/fx/history`, `/api/fx/correlations`, `/api/country/[iso3]`, and `/api/country/[iso3]/governance`
- 5 new API integration tests in `tests/integration/api-routes.test.ts` (15 total tests)

## [0.2.0] - Module 1

### Added
- `lib/schemas.ts` shared Zod contracts for FX spot rates, historical series, and correlation analysis
- `lib/math/fx.ts` `decimal.js` FX converter, cross-rate calculator, inverse rate, and volatility stats
- `lib/math/correlation.ts` aligned daily-return Pearson correlation engine (`>= 15` overlapping trading days)
- 9 unit tests across `tests/unit/fx.test.ts` and `tests/unit/correlation.test.ts`

## [0.1.0] - Module 0

### Added
- Baseline Next.js App Router scaffold with TypeScript `strict: true`, Tailwind CSS, and shadcn/ui
- `GET /api/health` endpoint, Vitest + Playwright (Chromium) harness, and GitHub Actions CI
