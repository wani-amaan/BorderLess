import Decimal from 'decimal.js';
import { buildCorrelationAnalysis, DEFAULT_MIN_OVERLAP_DAYS } from '@/lib/math/correlation';
import { computeHistoryStats } from '@/lib/math/fx';
import type {
  CorrelationsResponse,
  FxHistoryResponse,
  FxSeriesPoint,
} from '@/lib/schemas';

const FRANKFURTER_HOSTS = [
  'https://api.frankfurter.dev/v1',
  'https://api.frankfurter.app',
];

export const CORRELATION_ECB_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'CHF',
  'CAD',
  'AUD',
  'NZD',
  'INR',
  'CNY',
  'SEK',
  'NOK',
  'SGD',
  'HKD',
  'KRW',
  'MXN',
  'BRL',
  'ZAR',
] as const;

let cachedEcbCurrencies: { codes: Set<string>; expiresAt: number } | null = null;

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getDateWindow(days: number): { start: string; end: string } {
  const end = new Date();
  const start = new Date(end.getTime() - days * 86400_000);
  return {
    start: formatIsoDate(start),
    end: formatIsoDate(end),
  };
}

async function fetchJsonWithFallback<T>(pathAndQuery: string): Promise<T> {
  let lastError: unknown;
  for (const host of FRANKFURTER_HOSTS) {
    try {
      const res = await fetch(`${host}${pathAndQuery}`, {
        signal: AbortSignal.timeout(8000),
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`Frankfurter HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('Frankfurter request failed');
}

export async function getSupportedEcbCurrencies(): Promise<Set<string>> {
  if (cachedEcbCurrencies && Date.now() < cachedEcbCurrencies.expiresAt) {
    return cachedEcbCurrencies.codes;
  }

  const data = await fetchJsonWithFallback<Record<string, string>>('/currencies');
  const codes = new Set(Object.keys(data).map((c) => c.toUpperCase()));
  cachedEcbCurrencies = {
    codes,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  };
  return codes;
}

export async function fetchFxHistory(
  from: string,
  to: string,
  days: 30 | 90 | 180 | 365
): Promise<FxHistoryResponse> {
  const base = from.toUpperCase();
  const quote = to.toUpperCase();

  if (base === quote) {
    const today = formatIsoDate(new Date());
    const series: FxSeriesPoint[] = [{ date: today, rate: '1' }];
    return {
      from: base,
      to: quote,
      days,
      supported: true,
      unavailable_reason: null,
      series,
      stats: computeHistoryStats(series),
      provenance: {
        source: 'Identity (1:1)',
        observation_date: today,
        freshness_status: 'LIVE',
      },
    };
  }

  const ecbSet = await getSupportedEcbCurrencies();
  if (!ecbSet.has(base) || !ecbSet.has(quote)) {
    const unsupported = !ecbSet.has(base) ? base : quote;
    return {
      from: base,
      to: quote,
      days,
      supported: false,
      unavailable_reason: `Historical chart unavailable for ${unsupported} — Frankfurter covers ~31 ECB reference currencies (spot rate only).`,
      series: [],
      stats: null,
      provenance: {
        source: 'Frankfurter (ECB)',
        observation_date: null,
        freshness_status: 'UNAVAILABLE',
      },
    };
  }

  const { start, end } = getDateWindow(days);
  const payload = await fetchJsonWithFallback<{
    rates?: Record<string, Record<string, number>>;
  }>(`/${start}..${end}?base=${encodeURIComponent(base)}&symbols=${encodeURIComponent(quote)}`);

  const rawRates = payload.rates ?? {};
  const series: FxSeriesPoint[] = Object.entries(rawRates)
    .sort(([d1], [d2]) => d1.localeCompare(d2))
    .flatMap(([date, row]) => {
      const val = row[quote];
      if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) {
        return [];
      }
      return [{ date, rate: new Decimal(val).toString() }];
    });

  const lastDate = series.length > 0 ? series[series.length - 1].date : null;

  return {
    from: base,
    to: quote,
    days,
    supported: series.length > 0,
    unavailable_reason:
      series.length === 0 ? 'No ECB historical observations found for this window.' : null,
    series,
    stats: computeHistoryStats(series),
    provenance: {
      source: 'Frankfurter (ECB)',
      observation_date: lastDate,
      freshness_status: series.length > 0 ? 'HISTORICAL' : 'UNAVAILABLE',
    },
  };
}

export async function fetchCorrelations(
  base: string,
  days: 30 | 90 | 365
): Promise<CorrelationsResponse> {
  const normalizedBase = base.toUpperCase();
  const ecbSet = await getSupportedEcbCurrencies();

  if (!ecbSet.has(normalizedBase)) {
    return {
      base: normalizedBase,
      days,
      min_overlap_days: DEFAULT_MIN_OVERLAP_DAYS,
      supported: false,
      unavailable_reason: `Correlation analysis requires ECB daily historical series; ${normalizedBase} is not supported by Frankfurter.`,
      pairs: [],
      matrix: [],
      note: 'Shows historical daily-return co-movement — correlation does not imply causation.',
      provenance: {
        source: 'Frankfurter (ECB)',
        observation_date: null,
        freshness_status: 'UNAVAILABLE',
      },
    };
  }

  // Anchor series to EUR so every currency including the selected base has a genuine non-flat rate series
  const anchor = normalizedBase === 'EUR' ? 'USD' : 'EUR';
  const targetSymbols = CORRELATION_ECB_CURRENCIES.filter((c) => c !== anchor);
  if (normalizedBase !== anchor && !targetSymbols.includes(normalizedBase as (typeof targetSymbols)[number])) {
    targetSymbols.push(normalizedBase as (typeof targetSymbols)[number]);
  }

  const { start, end } = getDateWindow(days);
  const payload = await fetchJsonWithFallback<{
    rates?: Record<string, Record<string, number>>;
  }>(
    `/${start}..${end}?base=${encodeURIComponent(anchor)}&symbols=${encodeURIComponent(
      targetSymbols.join(',')
    )}`
  );

  const seriesByCurrency: Record<string, FxSeriesPoint[]> = {};
  for (const sym of targetSymbols) {
    seriesByCurrency[sym] = [];
  }

  const dates = Object.keys(payload.rates ?? {}).sort();
  for (const date of dates) {
    const row = payload.rates?.[date] ?? {};
    for (const sym of targetSymbols) {
      const val = row[sym];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        seriesByCurrency[sym].push({
          date,
          rate: new Decimal(val).toString(),
        });
      }
    }
  }

  // Re-express all series per 1 unit of normalizedBase (so correlations reflect co-movement against normalizedBase,
  // while keeping EUR/USD anchor included cleanly via inverse)
  const rebased: Record<string, FxSeriesPoint[]> = {};
  const baseSeriesMap = new Map(
    (seriesByCurrency[normalizedBase] ?? []).map((p) => [p.date, new Decimal(p.rate)])
  );

  for (const date of dates) {
    const basePerAnchor = baseSeriesMap.get(date);
    if (!basePerAnchor || basePerAnchor.lte(0)) continue;

    // Anchor currency measured in normalizedBase
    if (!rebased[anchor]) rebased[anchor] = [];
    rebased[anchor].push({
      date,
      rate: new Decimal(1).div(basePerAnchor).toString(),
    });

    for (const sym of targetSymbols) {
      if (sym === normalizedBase) continue;
      const symPerAnchor = payload.rates?.[date]?.[sym];
      if (typeof symPerAnchor === 'number' && Number.isFinite(symPerAnchor) && symPerAnchor > 0) {
        if (!rebased[sym]) rebased[sym] = [];
        rebased[sym].push({
          date,
          rate: new Decimal(symPerAnchor).div(basePerAnchor).toString(),
        });
      }
    }
  }

  // Keep selected base series (in anchor terms) so self-correlation & basket reference stay meaningful
  rebased[normalizedBase] = seriesByCurrency[normalizedBase] ?? [];

  const { pairs, matrix } = buildCorrelationAnalysis(
    normalizedBase,
    rebased,
    DEFAULT_MIN_OVERLAP_DAYS
  );

  const observationDate = dates.length > 0 ? dates[dates.length - 1] : null;

  return {
    base: normalizedBase,
    days,
    min_overlap_days: DEFAULT_MIN_OVERLAP_DAYS,
    supported: true,
    unavailable_reason: null,
    pairs,
    matrix,
    note: 'Shows historical daily-return co-movement — correlation does not imply causation.',
    provenance: {
      source: 'Frankfurter (ECB)',
      observation_date: observationDate,
      freshness_status: observationDate ? 'HISTORICAL' : 'UNAVAILABLE',
    },
  };
}
