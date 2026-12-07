# Changelog

All notable changes to BorderLess will be documented in this file.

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
