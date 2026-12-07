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

const IMF_INDICATORS = {
  gdp_usd: { code: 'NGDPD', scale: 1e9 },
  gdp_per_capita_usd: { code: 'NGDPDPC', scale: 1 },
  inflation_pct: { code: 'PCPIPCH', scale: 1 },
  population: { code: 'LP', scale: 1e6 },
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

async function fetchRestCountriesMeta(
  iso3: string
): Promise<WorldCountryEntry | undefined> {
  try {
    const res = await fetch(
      `https://restcountries.com/v3.1/alpha/${encodeURIComponent(
        iso3
      )}?fields=name,cca3,cca2,capital,currencies,latlng,region,subregion`,
      { signal: AbortSignal.timeout(6000), cache: 'no-store' }
    );
    if (!res.ok) return undefined;
    const data = (await res.json()) as WorldCountryEntry | WorldCountryEntry[];
    return Array.isArray(data) ? data[0] : data;
  } catch {
    return undefined;
  }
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

async function fetchImfSeries(
  iso3: string,
  imfCode: string,
  scale: number
): Promise<WorldBankPoint[]> {
  try {
    const url = `https://www.imf.org/external/datamapper/api/v1/${encodeURIComponent(
      imfCode
    )}/${encodeURIComponent(iso3)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6500),
      cache: 'no-store',
    });
    if (!res.ok) return [];

    const json = (await res.json()) as {
      values?: Record<string, Record<string, Record<string, number>>>;
    };
    const yearMap = json.values?.[imfCode]?.[iso3];
    if (!yearMap || typeof yearMap !== 'object') return [];

    const currentYear = new Date().getUTCFullYear();
    const points: WorldBankPoint[] = [];
    for (const [rawYear, rawVal] of Object.entries(yearMap)) {
      const year = Number(rawYear);
      if (
        !Number.isInteger(year) ||
        year > currentYear ||
        typeof rawVal !== 'number' ||
        !Number.isFinite(rawVal)
      ) {
        continue;
      }
      points.push({
        year,
        value: rawVal * scale,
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

  if (!country && iso3 !== 'EUU') {
    country = await fetchRestCountriesMeta(iso3);
  }

  const wbMeta = country ? null : await fetchWorldBankCountryMeta(iso3);

  if (!country && !wbMeta?.name && iso3 !== 'EUU') {
    throw new Error(`COUNTRY_NOT_FOUND:${iso3}`);
  }

  const [gdpWb, gdpCapWb, inflationWb, popWb] = await Promise.all([
    fetchWorldBankSeries(iso3, WB_INDICATORS.gdp_usd),
    fetchWorldBankSeries(iso3, WB_INDICATORS.gdp_per_capita_usd),
    fetchWorldBankSeries(iso3, WB_INDICATORS.inflation_pct),
    fetchWorldBankSeries(iso3, WB_INDICATORS.population),
  ]);

  let gdpInd = latestNonNull(gdpWb, 'World Bank Open Data');
  let gdpCapInd = latestNonNull(gdpCapWb, 'World Bank Open Data');
  let inflationInd = latestNonNull(inflationWb, 'World Bank Open Data');
  let popInd = latestNonNull(popWb, 'World Bank Open Data');

  let gdpSeries = gdpWb;
  let gdpCapSeries = gdpCapWb;
  let inflationSeries = inflationWb;
  let popSeries = popWb;

  // Secondary authoritative fallback: IMF DataMapper for any indicator where World Bank is null/unavailable
  const [gdpImf, gdpCapImf, infImf, popImf] = await Promise.all([
    gdpInd.value === null
      ? fetchImfSeries(iso3, IMF_INDICATORS.gdp_usd.code, IMF_INDICATORS.gdp_usd.scale)
      : Promise.resolve([]),
    gdpCapInd.value === null
      ? fetchImfSeries(
          iso3,
          IMF_INDICATORS.gdp_per_capita_usd.code,
          IMF_INDICATORS.gdp_per_capita_usd.scale
        )
      : Promise.resolve([]),
    inflationInd.value === null
      ? fetchImfSeries(
          iso3,
          IMF_INDICATORS.inflation_pct.code,
          IMF_INDICATORS.inflation_pct.scale
        )
      : Promise.resolve([]),
    popInd.value === null
      ? fetchImfSeries(iso3, IMF_INDICATORS.population.code, IMF_INDICATORS.population.scale)
      : Promise.resolve([]),
  ]);

  let usedImfFallback = false;
  if (gdpInd.value === null && gdpImf.length > 0) {
    const candidate = latestNonNull(gdpImf, 'IMF DataMapper');
    if (candidate.value !== null) {
      gdpInd = candidate;
      gdpSeries = gdpImf;
      usedImfFallback = true;
    }
  }
  if (gdpCapInd.value === null && gdpCapImf.length > 0) {
    const candidate = latestNonNull(gdpCapImf, 'IMF DataMapper');
    if (candidate.value !== null) {
      gdpCapInd = candidate;
      gdpCapSeries = gdpCapImf;
      usedImfFallback = true;
    }
  }
  if (inflationInd.value === null && infImf.length > 0) {
    const candidate = latestNonNull(infImf, 'IMF DataMapper');
    if (candidate.value !== null) {
      inflationInd = candidate;
      inflationSeries = infImf;
      usedImfFallback = true;
    }
  }
  if (popInd.value === null && popImf.length > 0) {
    const candidate = latestNonNull(popImf, 'IMF DataMapper');
    if (candidate.value !== null) {
      popInd = candidate;
      popSeries = popImf;
      usedImfFallback = true;
    }
  }

  const isEuAggregate = iso3 === 'EUU';
  const cca2 = isEuAggregate ? 'EU' : country?.cca2 ?? wbMeta?.iso2Code ?? null;
  const currencyEntries = Object.entries(country?.currencies ?? {});
  const primaryCurrencyCode = isEuAggregate
    ? 'EUR'
    : currencyEntries[0]?.[0]?.toUpperCase() ?? null;
  const primaryCurrencyName = isEuAggregate
    ? 'Euro'
    : currencyEntries[0]?.[1]?.name ?? null;

  const lat = isEuAggregate
    ? 50.85
    : typeof country?.latlng?.[0] === 'number'
    ? country.latlng[0]
    : Number(wbMeta?.latitude) || 0;
  const lng = isEuAggregate
    ? 4.35
    : typeof country?.latlng?.[1] === 'number'
    ? country.latlng[1]
    : Number(wbMeta?.longitude) || 0;

  const flagSvg = cca2 ? `https://flagcdn.com/${cca2.toLowerCase()}.svg` : '';
  const today = new Date().toISOString().slice(0, 10);

  return {
    iso3,
    cca2,
    name: isEuAggregate
      ? 'European Union'
      : country?.name?.common ?? wbMeta?.name ?? iso3,
    official_name: isEuAggregate
      ? 'European Union (27 Member States)'
      : country?.name?.official ?? wbMeta?.name ?? iso3,
    capital: isEuAggregate
      ? 'Brussels'
      : country?.capital?.[0] || wbMeta?.capitalCity || 'N/A',
    flag_svg: flagSvg,
    region: isEuAggregate
      ? 'Europe'
      : country?.region || wbMeta?.region?.value || 'N/A',
    subregion: isEuAggregate
      ? 'European Union'
      : country?.subregion || 'N/A',
    currency_code: primaryCurrencyCode,
    currency_name: primaryCurrencyName,
    latlng: [lat, lng],
    indicators: {
      gdp_usd: gdpInd,
      gdp_per_capita_usd: gdpCapInd,
      inflation_pct: inflationInd,
      population: popInd,
    },
    series_10y: {
      gdp_usd: gdpSeries,
      gdp_per_capita_usd: gdpCapSeries,
      inflation_pct: inflationSeries,
      population: popSeries,
    },
    provenance: {
      source: usedImfFallback
        ? 'World Countries + World Bank Open Data + IMF DataMapper'
        : 'World Countries + World Bank Open Data',
      observation_date: today,
      freshness_status: 'LIVE',
    },
  };
}
