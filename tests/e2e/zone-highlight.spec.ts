import { expect, test } from '@playwright/test';

const MOCK_RATES_USD = {
  base: 'USD',
  rates: {
    USD: '1',
    INR: '84.25',
    EUR: '0.92',
    GBP: '0.79',
    JPY: '150.4',
    AED: '3.6725',
    SAR: '3.75',
  },
  currencies: {
    USD: 'United States Dollar',
    INR: 'Indian Rupee',
    EUR: 'Euro',
    GBP: 'British Pound Sterling',
    JPY: 'Japanese Yen',
    AED: 'UAE Dirham',
    SAR: 'Saudi Riyal',
  },
  provenance: {
    source: 'ExchangeRate-API (Open)',
    observation_date: '2026-12-09',
    freshness_status: 'LIVE',
  },
};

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
      rate_per_usd: '84.25',
      central_bank: 'Reserve Bank of India (RBI)',
      head_of_state: 'Droupadi Murmu',
      head_of_government: 'Narendra Modi',
      indicators: {
        gdp_usd: { value: 3900000000000, year: 2024, source: 'World Bank Open Data' },
        gdp_per_capita_usd: { value: 2700, year: 2024, source: 'World Bank Open Data' },
        inflation_pct: { value: 4.7, year: 2024, source: 'IMF DataMapper' },
        population: { value: 1440000000, year: 2024, source: 'World Bank Open Data' },
      },
      official_links: [
        { label: 'Reserve Bank of India', url: 'https://www.rbi.org.in/', kind: 'central_bank' },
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
      member_iso3s: [
        'AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'CZE', 'DNK', 'EST', 'FIN',
        'FRA', 'DEU', 'GRC', 'HUN', 'IRL', 'ITA', 'LVA', 'LTU', 'LUX',
        'MLT', 'NLD', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE',
      ],
      member_currencies: [{ code: 'EUR', rate_per_usd: '0.92' }],
      macro_aggregate: null,
      official_links: [
        { label: 'European Union Portal', url: 'https://european-union.europa.eu/', kind: 'government' },
      ],
    },
  ],
  global_institutions: [
    {
      id: 'UN',
      name: 'United Nations',
      short_name: 'UN',
      headquarters: 'New York, USA',
      mandate: 'Primary intergovernmental organization.',
      borderless_integration: 'UN statistical cross-reference portals.',
      official_links: [{ label: 'United Nations', url: 'https://www.un.org/', kind: 'government' }],
    },
  ],
  fx_source: 'ExchangeRate-API (Open)',
  provenance: {
    source: 'World Bank + IMF DataMapper',
    observation_date: '2026-12-09',
    freshness_status: 'LIVE',
  },
};

test('Trade Bloc and Currency Zone map highlighting works from Powers & Blocs and map dropdown', async ({
  page,
}) => {
  await page.route('**/api/fx/rates?*', async (route) => {
    await route.fulfill({ json: MOCK_RATES_USD });
  });

  await page.route('**/api/fx/history?*', async (route) => {
    await route.fulfill({
      json: {
        from: 'USD',
        to: 'INR',
        days: 30,
        supported: true,
        unavailable_reason: null,
        series: [
          { date: '2026-11-10', rate: '84.10' },
          { date: '2026-12-09', rate: '84.25' },
        ],
        stats: {
          change_pct: '0.18',
          high: '84.30',
          low: '84.05',
          volatility_pct: '0.12',
        },
        provenance: {
          source: 'Frankfurter (ECB)',
          observation_date: '2026-12-09',
          freshness_status: 'LIVE',
        },
      },
    });
  });

  await page.route('**/api/institutions', async (route) => {
    await route.fulfill({ json: MOCK_INSTITUTIONS });
  });

  await page.goto('/');

  // 1. Open Powers & Blocs and jump to Highlight EU on Map
  await page.getByRole('button', { name: 'Powers & Blocs' }).click();
  await expect(page.getByTestId('powers-blocs-view')).toBeVisible();
  await expect(page.getByTestId('currency-zone-card-GCC')).toBeVisible();

  await page.getByTestId('highlight-bloc-EU').click();

  // Verify banner displays European Union (27) and switch to 2D map if needed
  const banner = page.getByTestId('active-zone-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('European Union (27)');

  const flatMap = page.getByTestId('flat-map-fallback');
  if (!(await flatMap.isVisible())) {
    await page.getByTestId('toggle-map-mode').click();
  }
  await expect(flatMap).toBeVisible();

  await expect(page.getByTestId('map-country-DEU').first()).toHaveAttribute('data-zone-member', 'true');
  await expect(page.getByTestId('map-country-FRA').first()).toHaveAttribute('data-zone-member', 'true');
  await expect(page.getByTestId('map-country-BGR').first()).toHaveAttribute('data-zone-member', 'true');

  // 2. Switch directly via map Blocs & Zones dropdown to CFA Franc Zones
  await page.getByTestId('zone-selector-trigger').click();
  await expect(page.getByTestId('zone-selector-menu')).toBeVisible();
  await page.getByTestId('zone-option-CFA').click();

  await expect(banner).toContainText('CFA Franc Zones');
  await expect(page.getByTestId('map-country-SEN').first()).toHaveAttribute('data-zone-member', 'true');
  await expect(page.getByTestId('map-country-CMR').first()).toHaveAttribute('data-zone-member', 'true');
  await expect(page.getByTestId('map-country-DEU').first()).not.toHaveAttribute('data-zone-member', 'true');

  // 3. Clear active highlight
  await page.getByTestId('clear-zone-highlight').click();
  await expect(banner).toBeHidden();
  await expect(page.getByTestId('map-country-SEN').first()).not.toHaveAttribute('data-zone-member', 'true');

  // 4. Jump from Powers & Blocs Currency Zone card (GCC)
  await page.getByRole('button', { name: 'Powers & Blocs' }).click();
  await page.getByTestId('highlight-zone-GCC').click();
  await expect(banner).toContainText('GCC Monetary & USD-Peg Zone');
  if (!(await flatMap.isVisible())) {
    await page.getByTestId('toggle-map-mode').click();
  }
  await expect(page.getByTestId('map-country-SAU').first()).toHaveAttribute('data-zone-member', 'true');
  await expect(page.getByTestId('map-country-ARE').first()).toHaveAttribute('data-zone-member', 'true');
});
