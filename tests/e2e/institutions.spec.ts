import { expect, test } from '@playwright/test';

const MOCK_INSTITUTIONS = {
  powers: [
    {
      iso3: 'IND',
      name: 'India',
      official_name: 'Republic of India',
      capital: 'New Delhi',
      flag_svg: 'https://flagcdn.com/in.svg',
      role_summary: 'Major Indo-Pacific economy, G20, BRICS+, and Quad member',
      currency_code: 'INR',
      rate_per_usd: '84.5',
      central_bank: 'Reserve Bank of India (RBI)',
      head_of_state: 'Droupadi Murmu',
      head_of_government: 'Narendra Modi',
      indicators: {
        gdp_usd: { value: 3912686000000, year: 2024, source: 'World Bank Open Data' },
        gdp_per_capita_usd: { value: 2696, year: 2024, source: 'World Bank Open Data' },
        inflation_pct: { value: 4.7, year: 2024, source: 'IMF DataMapper' },
        population: { value: 1450935791, year: 2024, source: 'World Bank Open Data' },
      },
      official_links: [
        { label: 'Reserve Bank of India', url: 'https://www.rbi.org.in/', kind: 'central_bank' },
        { label: 'RBI Data Portal (DBIE)', url: 'https://data.rbi.org.in/', kind: 'data_portal' },
      ],
      macro_source: 'World Countries + World Bank Open Data + IMF DataMapper',
    },
    {
      iso3: 'USA',
      name: 'United States',
      official_name: 'United States of America',
      capital: 'Washington, D.C.',
      flag_svg: 'https://flagcdn.com/us.svg',
      role_summary: 'Global reserve currency issuer (USD), G7, G20, and Quad member',
      currency_code: 'USD',
      rate_per_usd: '1',
      central_bank: 'Federal Reserve System',
      head_of_state: 'Donald Trump',
      head_of_government: 'Same as Head of State',
      indicators: {
        gdp_usd: { value: 29184890000000, year: 2024, source: 'World Bank Open Data' },
        gdp_per_capita_usd: { value: 85809, year: 2024, source: 'World Bank Open Data' },
        inflation_pct: { value: 2.95, year: 2024, source: 'World Bank Open Data' },
        population: { value: 340110988, year: 2024, source: 'World Bank Open Data' },
      },
      official_links: [
        { label: 'Federal Reserve', url: 'https://www.federalreserve.gov/', kind: 'central_bank' },
        { label: 'U.S. Treasury Fiscal Data', url: 'https://fiscaldata.treasury.gov/', kind: 'statistics' },
      ],
      macro_source: 'World Countries + World Bank Open Data',
    },
  ],
  blocs: [
    {
      id: 'EU',
      name: 'European Union',
      short_name: 'EU',
      headquarters: 'Brussels & Frankfurt',
      summary: 'Supranational single market of 27 European states.',
      primary_currency: 'EUR',
      primary_rate_per_usd: '0.92',
      member_iso3s: ['DEU', 'FRA', 'ITA'],
      member_currencies: [{ code: 'EUR', rate_per_usd: '0.92' }],
      macro_aggregate: {
        gdp_usd: { value: 19400000000000, year: 2024, source: 'World Bank Open Data' },
        gdp_per_capita_usd: { value: 43200, year: 2024, source: 'World Bank Open Data' },
        inflation_pct: { value: 2.4, year: 2024, source: 'World Bank Open Data' },
        population: { value: 449000000, year: 2024, source: 'World Bank Open Data' },
      },
      official_links: [
        { label: 'European Central Bank', url: 'https://www.ecb.europa.eu/', kind: 'central_bank' },
      ],
    },
    {
      id: 'ASEAN',
      name: 'Association of Southeast Asian Nations',
      short_name: 'ASEAN',
      headquarters: 'Jakarta, Indonesia',
      summary: 'Ten-nation Southeast Asian economic community.',
      primary_currency: null,
      primary_rate_per_usd: null,
      member_iso3s: ['IDN', 'SGP', 'MYS'],
      member_currencies: [{ code: 'SGD', rate_per_usd: '1.34' }],
      macro_aggregate: null,
      official_links: [
        { label: 'ASEAN Secretariat', url: 'https://asean.org/', kind: 'government' },
      ],
    },
  ],
  global_institutions: [
    {
      id: 'UN',
      name: 'United Nations',
      short_name: 'UN',
      headquarters: 'New York, USA',
      mandate: 'Intergovernmental organization for international law and UNdata benchmarks.',
      borderless_integration: 'Country coding standards + UN statistical portals.',
      official_links: [
        { label: 'United Nations', url: 'https://www.un.org/', kind: 'government' },
      ],
    },
    {
      id: 'ICJ',
      name: 'International Court of Justice',
      short_name: 'ICJ',
      headquarters: 'The Hague, Netherlands',
      mandate: 'Principal judicial organ of the United Nations.',
      borderless_integration: 'Direct access to ICJ rulings and pending cases.',
      official_links: [
        { label: 'ICJ Official Site', url: 'https://www.icj-cij.org/', kind: 'treaty' },
      ],
    },
  ],
  fx_source: 'ExchangeRate-API (Open)',
  provenance: {
    source: 'World Bank + IMF DataMapper + Official Central Banks & Portals',
    observation_date: '2026-12-07',
    freshness_status: 'LIVE',
  },
};

test('Powers & Blocs tab renders India RBI, USA Fed, EU, ASEAN, UN, and ICJ with drawer & converter actions', async ({
  page,
}) => {
  await page.route('**/api/fx/rates?*', async (route) => {
    await route.fulfill({
      json: {
        base: 'USD',
        rates: { USD: '1', INR: '84.5', EUR: '0.92' },
        currencies: { USD: 'US Dollar', INR: 'Indian Rupee', EUR: 'Euro' },
        provenance: {
          source: 'ExchangeRate-API (Open)',
          observation_date: '2026-12-07',
          freshness_status: 'LIVE',
        },
      },
    });
  });

  await page.route('**/api/fx/history?*', async (route) => {
    await route.fulfill({
      json: {
        from: 'USD',
        to: 'INR',
        days: 90,
        supported: true,
        unavailable_reason: null,
        series: [{ date: '2026-12-06', rate: '84.5' }],
        stats: { change_pct: '0.50', high: '84.6', low: '84.0', volatility_pct: '0.12' },
        provenance: {
          source: 'Frankfurter (ECB)',
          observation_date: '2026-12-07',
          freshness_status: 'LIVE',
        },
      },
    });
  });

  await page.route('**/api/institutions', async (route) => {
    await route.fulfill({ json: MOCK_INSTITUTIONS });
  });

  await page.route('**/api/country/IND', async (route) => {
    await route.fulfill({
      json: {
        iso3: 'IND',
        cca2: 'IN',
        name: 'India',
        official_name: 'Republic of India',
        capital: 'New Delhi',
        flag_svg: 'https://flagcdn.com/in.svg',
        region: 'Asia',
        subregion: 'Southern Asia',
        currency_code: 'INR',
        currency_name: 'Indian Rupee',
        latlng: [20, 77],
        indicators: MOCK_INSTITUTIONS.powers[0].indicators,
        series_10y: { gdp_usd: [], gdp_per_capita_usd: [], inflation_pct: [], population: [] },
        provenance: {
          source: 'World Countries + World Bank Open Data',
          observation_date: '2026-12-07',
          freshness_status: 'LIVE',
        },
      },
    });
  });

  await page.goto('/');

  await page.getByRole('button', { name: 'Powers & Blocs' }).click();
  const view = page.getByTestId('powers-blocs-view');
  await expect(view).toBeVisible();

  const indiaCard = page.getByTestId('power-card-IND');
  await expect(indiaCard).toContainText('Reserve Bank of India (RBI)');
  await expect(indiaCard.getByRole('link', { name: 'Reserve Bank of India' })).toHaveAttribute(
    'href',
    'https://www.rbi.org.in/'
  );

  const usaCard = page.getByTestId('power-card-USA');
  await expect(usaCard.getByRole('link', { name: 'Federal Reserve' })).toHaveAttribute(
    'href',
    'https://www.federalreserve.gov/'
  );

  await expect(page.getByTestId('bloc-card-EU')).toContainText('European Union');
  await expect(page.getByTestId('bloc-card-ASEAN')).toContainText('Jakarta, Indonesia');
  await expect(page.getByTestId('institution-card-UN')).toContainText('United Nations');
  await expect(page.getByTestId('institution-card-ICJ')).toContainText('The Hague, Netherlands');

  await indiaCard.getByRole('button', { name: '10Y Macro' }).click();
  await expect(page.getByTestId('country-info-drawer')).toBeVisible();
  await page.getByRole('button', { name: 'Close country drawer' }).click();

  await indiaCard.getByRole('button', { name: 'Convert' }).click();
  await expect(page.getByTestId('currency-select-from')).toContainText('INR');
});
