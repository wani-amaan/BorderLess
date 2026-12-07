import { expect, test } from '@playwright/test';

const MOCK_RATES_USD = {
  base: 'USD',
  rates: {
    USD: '1',
    INR: '84.25',
    EUR: '0.92',
    GBP: '0.79',
    JPY: '150.4',
    CAD: '1.39',
  },
  currencies: {
    USD: 'United States Dollar',
    INR: 'Indian Rupee',
    EUR: 'Euro',
    GBP: 'British Pound Sterling',
    JPY: 'Japanese Yen',
    CAD: 'Canadian Dollar',
  },
  provenance: {
    source: 'ExchangeRate-API (Open)',
    observation_date: '2026-12-06',
    freshness_status: 'LIVE',
  },
};

const MOCK_RATES_EUR = {
  base: 'EUR',
  rates: {
    EUR: '1',
    USD: '1.086957',
    INR: '91.576',
    GBP: '0.8587',
    JPY: '163.48',
    CAD: '1.5109',
  },
  currencies: MOCK_RATES_USD.currencies,
  provenance: MOCK_RATES_USD.provenance,
};

function makeCountryProfile(iso3: string) {
  const map: Record<string, unknown> = {
    USA: {
      iso3: 'USA',
      cca2: 'US',
      name: 'United States',
      official_name: 'United States of America',
      capital: 'Washington, D.C.',
      flag_svg: 'https://flagcdn.com/us.svg',
      region: 'Americas',
      subregion: 'North America',
      currency_code: 'USD',
      currency_name: 'United States Dollar',
      latlng: [38, -97],
      indicators: {
        gdp_usd: { value: 29184890000000, year: 2024, source: 'World Bank' },
        gdp_per_capita_usd: { value: 85809, year: 2024, source: 'World Bank' },
        inflation_pct: { value: 2.95, year: 2024, source: 'World Bank' },
        population: { value: 340110988, year: 2024, source: 'World Bank' },
      },
      series_10y: { gdp_usd: [], gdp_per_capita_usd: [], inflation_pct: [], population: [] },
      provenance: {
        source: 'World Countries + World Bank',
        observation_date: '2024',
        freshness_status: 'LIVE',
      },
    },
    DEU: {
      iso3: 'DEU',
      cca2: 'DE',
      name: 'Germany',
      official_name: 'Federal Republic of Germany',
      capital: 'Berlin',
      flag_svg: 'https://flagcdn.com/de.svg',
      region: 'Europe',
      subregion: 'Western Europe',
      currency_code: 'EUR',
      currency_name: 'Euro',
      latlng: [51, 9],
      indicators: {
        gdp_usd: { value: 4659929000000, year: 2024, source: 'World Bank' },
        gdp_per_capita_usd: { value: 55800, year: 2024, source: 'World Bank' },
        inflation_pct: { value: 2.26, year: 2024, source: 'World Bank' },
        population: { value: 83510950, year: 2024, source: 'World Bank' },
      },
      series_10y: { gdp_usd: [], gdp_per_capita_usd: [], inflation_pct: [], population: [] },
      provenance: {
        source: 'World Countries + World Bank',
        observation_date: '2024',
        freshness_status: 'LIVE',
      },
    },
    JPN: {
      iso3: 'JPN',
      cca2: 'JP',
      name: 'Japan',
      official_name: 'Japan',
      capital: 'Tokyo',
      flag_svg: 'https://flagcdn.com/jp.svg',
      region: 'Asia',
      subregion: 'Eastern Asia',
      currency_code: 'JPY',
      currency_name: 'Japanese Yen',
      latlng: [36, 138],
      indicators: {
        gdp_usd: { value: 4026210000000, year: 2024, source: 'World Bank' },
        gdp_per_capita_usd: { value: 32475, year: 2024, source: 'World Bank' },
        inflation_pct: { value: 2.74, year: 2024, source: 'World Bank' },
        population: { value: 123975371, year: 2024, source: 'World Bank' },
      },
      series_10y: { gdp_usd: [], gdp_per_capita_usd: [], inflation_pct: [], population: [] },
      provenance: {
        source: 'World Countries + World Bank',
        observation_date: '2024',
        freshness_status: 'LIVE',
      },
    },
  };
  return map[iso3] ?? map.USA;
}

function makeGovernance(iso3: string) {
  const map: Record<string, unknown> = {
    USA: {
      iso3: 'USA',
      head_of_state: 'Donald Trump',
      head_of_government: 'Same as Head of State',
      central_bank: 'Federal Reserve System',
      government_url: 'https://www.usa.gov/',
      head_of_state_office_url: 'https://www.whitehouse.gov/',
      head_of_government_office_url: null,
      central_bank_url: 'https://www.federalreserve.gov/',
      provenance: {
        source: 'Wikidata SPARQL',
        observation_date: '2026-12-06',
        freshness_status: 'LIVE',
      },
    },
    DEU: {
      iso3: 'DEU',
      head_of_state: 'Frank-Walter Steinmeier',
      head_of_government: 'Friedrich Merz',
      central_bank: 'Deutsche Bundesbank',
      government_url: 'https://www.bundesregierung.de/',
      head_of_state_office_url: 'https://www.bundespraesident.de/',
      head_of_government_office_url: 'https://www.bundeskanzler.de/',
      central_bank_url: 'https://www.bundesbank.de/',
      provenance: {
        source: 'Wikidata SPARQL',
        observation_date: '2026-12-06',
        freshness_status: 'LIVE',
      },
    },
    JPN: {
      iso3: 'JPN',
      head_of_state: 'Naruhito',
      head_of_government: 'Not listed in Wikidata',
      central_bank: 'Bank of Japan',
      government_url: null,
      head_of_state_office_url: null,
      head_of_government_office_url: null,
      central_bank_url: 'https://www.boj.or.jp/',
      provenance: {
        source: 'Wikidata SPARQL',
        observation_date: '2026-12-06',
        freshness_status: 'LIVE',
      },
    },
  };
  return map[iso3] ?? map.USA;
}

function makeCorrelations(base: string, days: number) {
  if (base === 'EUR') {
    return {
      base: 'EUR',
      days,
      min_overlap_days: 15,
      supported: true,
      unavailable_reason: null,
      pairs: [
        { currency: 'GBP', pearson_r: 0.742, overlap_days: 60, strength: 'STRONG_POS' },
        { currency: 'USD', pearson_r: -0.512, overlap_days: 60, strength: 'MODERATE_NEG' },
        { currency: 'JPY', pearson_r: 0.215, overlap_days: 60, strength: 'WEAK' },
      ],
      matrix: [
        { a: 'EUR', b: 'EUR', pearson_r: 1, overlap_days: 60 },
        { a: 'EUR', b: 'GBP', pearson_r: 0.742, overlap_days: 60 },
        { a: 'GBP', b: 'EUR', pearson_r: 0.742, overlap_days: 60 },
        { a: 'GBP', b: 'GBP', pearson_r: 1, overlap_days: 60 },
        { a: 'EUR', b: 'USD', pearson_r: -0.512, overlap_days: 60 },
        { a: 'USD', b: 'EUR', pearson_r: -0.512, overlap_days: 60 },
        { a: 'USD', b: 'USD', pearson_r: 1, overlap_days: 60 },
      ],
      note: 'Shows historical daily-return co-movement \u2014 correlation does not imply causation.',
      provenance: {
        source: 'Frankfurter (ECB)',
        observation_date: '2026-12-06',
        freshness_status: 'LIVE',
      },
    };
  }

  const eurCorr = days === 30 ? 0.654 : 0.812;
  return {
    base: 'USD',
    days,
    min_overlap_days: 15,
    supported: true,
    unavailable_reason: null,
    pairs: [
      { currency: 'CAD', pearson_r: 0.584, overlap_days: 62, strength: 'MODERATE_POS' },
      { currency: 'EUR', pearson_r: eurCorr, overlap_days: 62, strength: 'STRONG_POS' },
      { currency: 'JPY', pearson_r: -0.391, overlap_days: 62, strength: 'MODERATE_NEG' },
    ],
    matrix: [
      { a: 'USD', b: 'USD', pearson_r: 1, overlap_days: 62 },
      { a: 'USD', b: 'CAD', pearson_r: 0.584, overlap_days: 62 },
      { a: 'CAD', b: 'USD', pearson_r: 0.584, overlap_days: 62 },
      { a: 'CAD', b: 'CAD', pearson_r: 1, overlap_days: 62 },
      { a: 'USD', b: 'EUR', pearson_r: eurCorr, overlap_days: 62 },
      { a: 'EUR', b: 'USD', pearson_r: eurCorr, overlap_days: 62 },
      { a: 'EUR', b: 'EUR', pearson_r: 1, overlap_days: 62 },
    ],
    note: 'Shows historical daily-return co-movement \u2014 correlation does not imply causation.',
    provenance: {
      source: 'Frankfurter (ECB)',
      observation_date: '2026-12-06',
      freshness_status: 'LIVE',
    },
  };
}

test('Leaders & Banks atlas and Currency Correlations work end-to-end', async ({
  page,
}) => {
  await page.route('**/api/fx/rates?*', async (route) => {
    const url = new URL(route.request().url());
    const base = url.searchParams.get('base') ?? 'USD';
    await route.fulfill({
      json: base === 'EUR' ? MOCK_RATES_EUR : MOCK_RATES_USD,
    });
  });

  await page.route('**/api/fx/history?*', async (route) => {
    const url = new URL(route.request().url());
    const from = url.searchParams.get('from') ?? 'USD';
    const to = url.searchParams.get('to') ?? 'INR';
    const days = Number(url.searchParams.get('days') ?? '30');
    await route.fulfill({
      json: {
        from,
        to,
        days,
        supported: true,
        unavailable_reason: null,
        series: [
          { date: '2026-11-10', rate: '0.8500' },
          { date: '2026-12-06', rate: '0.8587' },
        ],
        stats: {
          change_pct: '1.02',
          high: '0.8610',
          low: '0.8480',
          volatility_pct: '0.35',
        },
        provenance: {
          source: 'Frankfurter (ECB)',
          observation_date: '2026-12-06',
          freshness_status: 'LIVE',
        },
      },
    });
  });

  await page.route('**/api/country/*/governance', async (route) => {
    const match = route.request().url().match(/\/api\/country\/([A-Z]{3})\/governance/);
    const iso3 = match ? match[1] : 'USA';
    await route.fulfill({ json: makeGovernance(iso3) });
  });

  await page.route('**/api/country/*', async (route) => {
    if (route.request().url().endsWith('/governance')) {
      return route.fallback();
    }
    const match = route.request().url().match(/\/api\/country\/([A-Z]{3})/);
    const iso3 = match ? match[1] : 'USA';
    await route.fulfill({ json: makeCountryProfile(iso3) });
  });

  await page.route('**/api/fx/correlations?*', async (route) => {
    const url = new URL(route.request().url());
    const base = url.searchParams.get('base') ?? 'USD';
    const days = Number(url.searchParams.get('days') ?? '90');
    await route.fulfill({ json: makeCorrelations(base, days) });
  });

  await page.goto('/');

  // 1. Switch to Leaders & Banks tab
  await page.getByRole('button', { name: 'Leaders & Banks' }).click();

  // Search for United States -> verify "Same as Head of State", Federal Reserve System, and official links
  const searchInput = page.getByLabel('Jump to country on Leaders & Banks atlas');
  await searchInput.fill('United States');
  await page.getByRole('button', { name: /United States\s+USA/i }).click();

  const hud = page.getByTestId('governance-hud-card');
  await expect(hud).toBeVisible();
  await expect(hud).toContainText('Donald Trump');
  await expect(hud).toContainText('Same as Head of State');
  await expect(hud).toContainText('Federal Reserve System');

  const linksBox = hud.getByTestId('governance-official-links');
  await expect(linksBox).toBeVisible();
  await expect(linksBox.getByRole('link', { name: 'Head of State Office' })).toHaveAttribute(
    'href',
    'https://www.whitehouse.gov/'
  );
  await expect(linksBox.getByRole('link', { name: 'Central Bank Website' })).toHaveAttribute(
    'href',
    'https://www.federalreserve.gov/'
  );

  // Search for Japan -> verify "Not listed in Wikidata" fallback
  await searchInput.fill('Japan');
  await page.getByRole('button', { name: /Japan\s+JPN/i }).click();
  await expect(hud).toContainText('Naruhito');
  await expect(hud).toContainText('Not listed in Wikidata');
  await expect(hud).toContainText('Bank of Japan');

  // Ensure 2D map works, click Germany (DEU), then jump to Converter with EUR
  const flatMap = page.getByTestId('flat-map-fallback');
  if (!(await flatMap.isVisible())) {
    await page.getByTestId('toggle-map-mode').click();
  }
  await expect(flatMap).toBeVisible();
  await page.getByTestId('map-country-DEU').click({ force: true });

  await expect(hud).toContainText('Frank-Walter Steinmeier');
  await expect(hud).toContainText('Friedrich Merz');
  await expect(hud).toContainText('Deutsche Bundesbank');

  await hud.getByRole('button', { name: 'Convert this currency' }).click();
  await expect(page.getByTestId('currency-select-from')).toContainText('EUR');

  // 2. Switch to Correlations tab
  await page.getByRole('button', { name: 'Correlations' }).click();
  await expect(page.getByTestId('correlations-view')).toBeVisible();
  await expect(page.getByTestId('correlation-matrix-table')).toBeVisible();

  // Click EUR node on the SVG network
  await page.getByTestId('corr-node-EUR').click();
  const detail = page.getByTestId('corr-selected-detail');
  await expect(detail).toContainText('USD / EUR');
  await expect(detail).toContainText('0.8120');

  // Toggle timeframe to 30D
  await page.getByRole('button', { name: '30D' }).click();
  await expect(detail).toContainText('0.6540');

  // Switch base currency to EUR and jump to pair chart (EUR / GBP)
  await page.locator('#corr-base-select').selectOption('EUR');
  await expect(detail).toContainText('EUR / GBP');
  await detail.getByRole('button', { name: 'Open Pair Chart' }).click();

  await expect(page.getByTestId('currency-select-from')).toContainText('EUR');
  await expect(page.getByTestId('currency-select-to')).toContainText('GBP');
});
