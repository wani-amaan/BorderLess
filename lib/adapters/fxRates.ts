import Decimal from 'decimal.js';
import type { FxRatesResponse } from '@/lib/schemas';

const OPEN_ER_BASE = 'https://open.er-api.com/v6/latest';
const FAWAZ_JSDELIVR_BASE =
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies';
const FAWAZ_PAGES_BASE =
  'https://latest.currency-api.pages.dev/v1/currencies';
const FRANKFURTER_LATEST_BASE = 'https://api.frankfurter.dev/v1/latest';

function getCurrencyDisplayNames(): Intl.DisplayNames | null {
  try {
    return new Intl.DisplayNames(['en'], { type: 'currency' });
  } catch {
    return null;
  }
}

function buildCurrencyNames(codes: string[]): Record<string, string> {
  const display = getCurrencyDisplayNames();
  const map: Record<string, string> = {};
  for (const code of codes) {
    try {
      const label = display?.of(code);
      map[code] = label && label !== code ? label : code;
    } catch {
      map[code] = code;
    }
  }
  return map;
}

function normalizeDateFromUnix(unixSeconds: unknown): string {
  if (typeof unixSeconds === 'number' && Number.isFinite(unixSeconds)) {
    return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

async function fetchFromOpenErApi(base: string): Promise<FxRatesResponse> {
  const res = await fetch(`${OPEN_ER_BASE}/${encodeURIComponent(base)}`, {
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Open ExchangeRate-API returned HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    result?: string;
    time_last_update_unix?: number;
    rates?: Record<string, number>;
    'error-type'?: string;
  };
  if (data.result !== 'success' || !data.rates || typeof data.rates !== 'object') {
    throw new Error(data['error-type'] || 'Open ExchangeRate-API returned invalid payload');
  }

  const rates: Record<string, string> = {};
  for (const [rawCode, val] of Object.entries(data.rates)) {
    const code = rawCode.toUpperCase();
    if (/^[A-Z]{3}$/.test(code) && typeof val === 'number' && Number.isFinite(val) && val > 0) {
      rates[code] = new Decimal(val).toString();
    }
  }
  if (!rates[base]) {
    rates[base] = '1';
  }

  const observationDate = normalizeDateFromUnix(data.time_last_update_unix);
  return {
    base,
    rates,
    currencies: buildCurrencyNames(Object.keys(rates).sort()),
    provenance: {
      source: 'ExchangeRate-API (Open)',
      observation_date: observationDate,
      freshness_status: 'LIVE',
    },
  };
}

async function fetchFromFawazHost(
  hostBase: string,
  base: string
): Promise<FxRatesResponse> {
  const lower = base.toLowerCase();
  const res = await fetch(`${hostBase}/${encodeURIComponent(lower)}.json`, {
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Fawaz currency-api returned HTTP ${res.status}`);
  }
  const data = (await res.json()) as Record<string, unknown>;
  const rawRates = data[lower];
  if (!rawRates || typeof rawRates !== 'object') {
    throw new Error('Fawaz currency-api missing rates map');
  }

  const rates: Record<string, string> = {};
  for (const [rawCode, val] of Object.entries(rawRates as Record<string, unknown>)) {
    const code = rawCode.toUpperCase();
    if (/^[A-Z]{3}$/.test(code) && typeof val === 'number' && Number.isFinite(val) && val > 0) {
      rates[code] = new Decimal(val).toString();
    }
  }
  if (!rates[base]) {
    rates[base] = '1';
  }

  const observationDate =
    typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)
      ? data.date
      : new Date().toISOString().slice(0, 10);

  return {
    base,
    rates,
    currencies: buildCurrencyNames(Object.keys(rates).sort()),
    provenance: {
      source: 'Fawazahmed0 Currency API',
      observation_date: observationDate,
      freshness_status: 'LIVE',
    },
  };
}

async function fetchFromFrankfurterEcb(base: string): Promise<FxRatesResponse> {
  const res = await fetch(
    `${FRANKFURTER_LATEST_BASE}?base=${encodeURIComponent(base)}`,
    {
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    }
  );
  if (!res.ok) {
    throw new Error(`Frankfurter ECB returned HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    date?: string;
    rates?: Record<string, number>;
  };
  if (!data.rates || typeof data.rates !== 'object') {
    throw new Error('Frankfurter ECB missing rates map');
  }

  const rates: Record<string, string> = {};
  for (const [rawCode, val] of Object.entries(data.rates)) {
    const code = rawCode.toUpperCase();
    if (/^[A-Z]{3}$/.test(code) && typeof val === 'number' && Number.isFinite(val) && val > 0) {
      rates[code] = new Decimal(val).toString();
    }
  }
  rates[base] = '1';

  const observationDate =
    typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)
      ? data.date
      : new Date().toISOString().slice(0, 10);

  return {
    base,
    rates,
    currencies: buildCurrencyNames(Object.keys(rates).sort()),
    provenance: {
      source: 'Frankfurter (ECB)',
      observation_date: observationDate,
      freshness_status: 'LIVE',
    },
  };
}

export async function fetchLiveSpotRates(base: string): Promise<FxRatesResponse> {
  const normalizedBase = base.toUpperCase();
  try {
    return await fetchFromOpenErApi(normalizedBase);
  } catch {
    try {
      return await fetchFromFawazHost(FAWAZ_JSDELIVR_BASE, normalizedBase);
    } catch {
      try {
        return await fetchFromFawazHost(FAWAZ_PAGES_BASE, normalizedBase);
      } catch {
        return await fetchFromFrankfurterEcb(normalizedBase);
      }
    }
  }
}
