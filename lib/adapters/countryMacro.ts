import type {
  CountryProfileResponse,
  MacroIndicator,
  WorldBankPoint,
} from '@/lib/schemas';

const WORLD_COUNTRIES_URL =
  'https://cdn.jsdelivr.net/npm/world-countries@5/countries.json';

const WB_INDICATORS = {
  gdp_usd: 'NY.GDP.MKTP.CD',
  gdp_per_capita_usd: 'NY.GDP.PCAP.CD',
  inflation_pct: 'FP.CPI.TOTL.ZG',
  population: 'SP.POP.TOTL',
} as const;

interface WorldCountryEntry {
  name?: { common?: string; official?: string };
  cca3?: string;
  cca2?: string;
  capital?: string[];
  currencies?: Record<string, { name?: string; symbol?: string }>;
  latlng?: number[];
  region?: string;
  subregion?: string;
}

let cachedCountriesIndex: {
  byIso3: Map<string, WorldCountryEntry>;
  expiresAt: number;
} | null = null;

async function getWorldCountriesIndex(): Promise<Map<string, WorldCountryEntry>> {
  if (cachedCountriesIndex && Date.now() < cachedCountriesIndex.expiresAt) {
    return cachedCountriesIndex.byIso3;
  }

  const res = await fetch(WORLD_COUNTRIES_URL, {
    signal: AbortSignal.timeout(10000),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`world-countries dataset returned HTTP ${res.status}`);
  }

  const list = (await res.json()) as WorldCountryEntry[];
  const byIso3 = new Map<string, WorldCountryEntry>();
  for (const item of list) {
    const code = item.cca3?.toUpperCase();
    if (code && /^[A-Z]{3}$/.test(code)) {
      byIso3.set(code, item);
    }
  }

  cachedCountriesIndex = {
    byIso3,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  };
  return byIso3;
}

async function fetchWorldBankCountryMeta(iso3: string): Promise<{
  name?: string;
  iso2Code?: string;
  capitalCity?: string;
  region?: { value?: string };
  latitude?: string;
  longitude?: string;
} | null> {
  try {
    const res = await fetch(
      `https://api.worldbank.org/v2/country/${encodeURIComponent(iso3)}?format=json`,
      { signal: AbortSignal.timeout(8000), cache: 'no-store' }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as unknown[];
    const rows = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];
    return (rows[0] as Record<string, unknown>) ?? null;
  } catch {
    return null;
  }
}

async function fetchWorldBankSeries(
  iso3: string,
  indicatorCode: string
): Promise<WorldBankPoint[]> {
  try {
    const url = `https://api.worldbank.org/v2/country/${encodeURIComponent(
      iso3
    )}/indicator/${encodeURIComponent(indicatorCode)}?per_page=15&format=json`;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (!res.ok) return [];

    const json = (await res.json()) as unknown[];
    const rows = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];

    const points: WorldBankPoint[] = [];
    for (const row of rows as Array<{ date?: string; value?: number | null }>) {
      const year = Number(row.date);
      if (!Number.isInteger(year)) continue;
      points.push({
        year,
        value: typeof row.value === 'number' && Number.isFinite(row.value) ? row.value : null,
      });
    }

    return points.sort((a, b) => a.year - b.year).slice(-10);
  } catch {
    return [];
  }
}

function latestNonNull(
  series: WorldBankPoint[],
  source: string
): MacroIndicator {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].value !== null) {
      return {
        value: series[i].value,
        year: series[i].year,
        source,
      };
    }
  }
  return {
    value: null,
    year: null,
    source,
  };
}

export async function fetchCountryProfile(
  iso3Input: string
): Promise<CountryProfileResponse> {
  const iso3 = iso3Input.toUpperCase();

  let country: WorldCountryEntry | undefined;
  try {
    const index = await getWorldCountriesIndex();
    country = index.get(iso3);
  } catch {
    country = undefined;
  }

  const wbMeta = country ? null : await fetchWorldBankCountryMeta(iso3);

  if (!country && !wbMeta?.name) {
    throw new Error(`COUNTRY_NOT_FOUND:${iso3}`);
  }

  const [gdpSeries, gdpCapSeries, inflationSeries, popSeries] = await Promise.all([
    fetchWorldBankSeries(iso3, WB_INDICATORS.gdp_usd),
    fetchWorldBankSeries(iso3, WB_INDICATORS.gdp_per_capita_usd),
    fetchWorldBankSeries(iso3, WB_INDICATORS.inflation_pct),
    fetchWorldBankSeries(iso3, WB_INDICATORS.population),
  ]);

  const cca2 = country?.cca2 ?? wbMeta?.iso2Code ?? null;
  const currencyEntries = Object.entries(country?.currencies ?? {});
  const primaryCurrencyCode = currencyEntries[0]?.[0]?.toUpperCase() ?? null;
  const primaryCurrencyName = currencyEntries[0]?.[1]?.name ?? null;

  const lat =
    typeof country?.latlng?.[0] === 'number'
      ? country.latlng[0]
      : Number(wbMeta?.latitude) || 0;
  const lng =
    typeof country?.latlng?.[1] === 'number'
      ? country.latlng[1]
      : Number(wbMeta?.longitude) || 0;

  const flagSvg = cca2 ? `https://flagcdn.com/${cca2.toLowerCase()}.svg` : '';
  const today = new Date().toISOString().slice(0, 10);

  return {
    iso3,
    cca2,
    name: country?.name?.common ?? wbMeta?.name ?? iso3,
    official_name: country?.name?.official ?? wbMeta?.name ?? iso3,
    capital: country?.capital?.[0] || wbMeta?.capitalCity || 'N/A',
    flag_svg: flagSvg,
    region: country?.region || wbMeta?.region?.value || 'N/A',
    subregion: country?.subregion || 'N/A',
    currency_code: primaryCurrencyCode,
    currency_name: primaryCurrencyName,
    latlng: [lat, lng],
    indicators: {
      gdp_usd: latestNonNull(gdpSeries, 'World Bank Open Data'),
      gdp_per_capita_usd: latestNonNull(gdpCapSeries, 'World Bank Open Data'),
      inflation_pct: latestNonNull(inflationSeries, 'World Bank Open Data'),
      population: latestNonNull(popSeries, 'World Bank Open Data'),
    },
    series_10y: {
      gdp_usd: gdpSeries,
      gdp_per_capita_usd: gdpCapSeries,
      inflation_pct: inflationSeries,
      population: popSeries,
    },
    provenance: {
      source: 'World Countries + World Bank Open Data',
      observation_date: today,
      freshness_status: 'LIVE',
    },
  };
}
