# Changelog

All notable changes to BorderLess will be documented in this file.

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
