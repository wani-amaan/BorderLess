export interface CountryMetaItem {
  iso3: string;
  cca2: string | null;
  name: string;
  currency_code: string | null;
  currency_name: string | null;
  lat: number;
  lng: number;
}

export interface GeoFeatureProperties {
  ISO_A3: string;
  NAME: string;
  NAME_LONG: string;
  LABEL_Y: number | null;
  LABEL_X: number | null;
}

export interface GeoFeature {
  type: 'Feature';
  properties: GeoFeatureProperties;
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
}

export interface GeoCollection {
  type: 'FeatureCollection';
  features: GeoFeature[];
}

export const CURRENCY_PRIMARY_ISO3: Record<string, string> = {
  USD: 'USA',
  EUR: 'DEU',
  GBP: 'GBR',
  INR: 'IND',
  JPY: 'JPN',
  AUD: 'AUS',
  CAD: 'CAN',
  CHF: 'CHE',
  CNY: 'CHN',
  NZD: 'NZL',
  SEK: 'SWE',
  NOK: 'NOR',
  SGD: 'SGP',
  HKD: 'HKG',
  KRW: 'KOR',
  MXN: 'MEX',
  BRL: 'BRA',
  ZAR: 'ZAF',
  AED: 'ARE',
  SAR: 'SAU',
  TRY: 'TUR',
  IDR: 'IDN',
  THB: 'THA',
  MYR: 'MYS',
  PHP: 'PHL',
  VND: 'VNM',
  PLN: 'POL',
  PKR: 'PAK',
  BDT: 'BGD',
  EGP: 'EGY',
  NGN: 'NGA',
  KES: 'KEN',
  ILS: 'ISR',
  RUB: 'RUS',
  ARS: 'ARG',
  CLP: 'CHL',
  COP: 'COL',
};

export function findPrimaryCountryForCurrency(
  currencyCode: string,
  countries: CountryMetaItem[]
): CountryMetaItem | null {
  const code = currencyCode.toUpperCase();
  const preferredIso3 = CURRENCY_PRIMARY_ISO3[code];
  if (preferredIso3) {
    const exact = countries.find((c) => c.iso3 === preferredIso3);
    if (exact) return exact;
  }
  return countries.find((c) => c.currency_code === code) ?? null;
}

export function formatCompactNumber(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  const abs = Math.abs(value);
  if (abs >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function formatPopulation(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toLocaleString('en-US');
}
