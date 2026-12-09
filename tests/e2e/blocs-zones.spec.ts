import { expect, test } from '@playwright/test';

const MOCK_RATES_USD = {
  base: 'USD',
  rates: { USD: '1', INR: '84.25', EUR: '0.92', GBP: '0.79', JPY: '151.2' },
  currencies: {
    USD: 'United States Dollar',
    INR: 'Indian Rupee',
    EUR: 'Euro',
    GBP: 'British Pound Sterling',
    JPY: 'Japanese Yen',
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
      role_summary: 'Major Indo-Pacific economy',
      currency_code: 'INR',
      rate_per_usd: '84.25',
      central_bank: 'Reserve Bank of India (RBI)',
      head_of_state: 'Droupadi Murmu',
      head_of_government: 'Narendra Modi',
      indicators: {
        gdp_usd: { value: 3912686000000, year: 2024, source: 'World Bank' },
        gdp_per_capita_usd: { value: 2696, year: 2024, source: 'World Bank' },
        inflation_pct: { value: 4.95, year: 2024, source: 'World Bank' },
        population: { value: 1450935791, year: 2024, source: 'World Bank' },
      },
      official_links: [
        { label: 'Reserve Bank of India', url: 'https://www.rbi.org.in/', kind: 'central_bank' },
      ],
      macro_source: 'World Bank',
    },
  ],
  blocs: [
    {
      id: 'EU',
      name: 'European Union',
      short_name: 'EU',
      headquarters: 'Brussels, Belgium',
      hq_coords: [50.8503, 4.3517],
      founded_year: 1993,
      mandate_focus: 'Single Market, Customs Union & Monetary Governance',
      summary: 'Supranational single market of 27 European states.',
      primary_currency: 'EUR',
      primary_rate_per_usd: '0.92',
      member_iso3s: ['FRA', 'DEU', 'ITA', 'ESP'],
      member_currencies: [{ code: 'EUR', rate_per_usd: '0.92' }],
      macro_aggregate: null,
      official_links: [
        { label: 'European Union Portal', url: 'https://european-union.europa.eu/', kind: 'government' },
      ],
    },
    {
      id: 'MERCOSUR',
      name: 'Southern Common Market (Mercosur)',
      short_name: 'Mercosur',
      headquarters: 'Montevideo, Uruguay',
      hq_coords: [-34.9011, -56.1645],
      founded_year: 1991,
      mandate_focus: 'South American Customs Union',
      summary: 'South American customs union.',
      primary_currency: null,
      primary_rate_per_usd: null,
      member_iso3s: ['ARG', 'BRA', 'PRY', 'URY', 'BOL'],
      member_currencies: [{ code: 'BRL', rate_per_usd: '5.80' }],
      macro_aggregate: null,
      official_links: [],
    },
  ],
  global_institutions: [
    {
      id: 'UN',
      name: 'United Nations',
      short_name: 'UN',
      headquarters: 'New York, USA',
      mandate: 'International law & peace',
      borderless_integration: 'ISO & UNdata standards',
      official_links: [],
    },
  ],
  fx_source: 'ExchangeRate-API (Open)',
  provenance: {
    source: 'World Bank + IMF',
    observation_date: '2026-12-09',
    freshness_status: 'LIVE',
  },
};

test('Blocs & Zones dropdown is hidden on Converter, searchable on Leaders & Banks, and shows country names + HQ marker on map', async ({ page }) => {
  await page.route('**/api/fx/rates**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_RATES_USD) });
  });
  await page.route('**/api/fx/history**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        from: 'USD',
        to: 'INR',
        days: 90,
        supported: true,
        unavailable_reason: null,
        stats: { change_pct: '0.2', high: '84.5', low: '83.9', volatility_pct: '0.15' },
        series: [{ date: '2026-12-09', rate: '84.25' }],
        provenance: { source: 'Frankfurter (ECB)', observation_date: '2026-12-09', freshness_status: 'LIVE' },
      }),
    });
  });
  await page.route('**/api/institutions', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_INSTITUTIONS) });
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  // 1. Converter & Globe stays pure FX: no Blocs & Zones trigger
  await expect(page.getByTestId('zone-selector-trigger')).toHaveCount(0);

  // 2. Leaders & Banks tab displays searchable Blocs & Zones menu
  await page.getByRole('button', { name: /Leaders & Banks/i }).click();
  const trigger = page.getByTestId('zone-selector-trigger');
  await expect(trigger).toBeVisible();
  await trigger.click();

  const menu = page.getByTestId('zone-selector-menu');
  await expect(menu).toBeVisible();
  await menu.getByPlaceholder(/Search blocs/i).fill('Mercosur');
  await expect(page.getByTestId('zone-option-MERCOSUR')).toBeVisible();
  await page.getByTestId('zone-option-MERCOSUR').click();

  await expect(page.getByTestId('active-zone-banner')).toContainText('HQ: Montevideo, Uruguay');

  // Ensure 2D SVG map is visible so DOM country labels & HQ pin are directly verifiable
  if (!(await page.getByTestId('flat-map-fallback').isVisible())) {
    await page.getByTestId('toggle-map-mode').click();
  }
  await expect(page.getByTestId('zone-member-labels')).toContainText('Brazil');
  await expect(page.getByTestId('zone-member-labels')).toContainText('Argentina');
  await expect(page.getByTestId('map-hq-marker')).toContainText('HQ: Montevideo, Uruguay');

  // 3. Powers & Blocs shows expanded zones & routes Highlight on Map back to Leaders & Banks
  await page.getByRole('button', { name: /Powers & Blocs/i }).click();
  await expect(page.getByTestId('bloc-card-MERCOSUR')).toContainText('Brazil');
  await expect(page.getByTestId('currency-zone-card-USD_ZONE')).toBeVisible();
  await page.getByTestId('highlight-bloc-EU').click();

  await expect(page.getByTestId('zone-selector-trigger')).toBeVisible();
  await expect(page.getByTestId('active-zone-banner')).toContainText('European Union');
  await expect(page.getByTestId('map-hq-marker')).toContainText('HQ: Brussels, Belgium');
  await expect(page.getByTestId('zone-member-labels')).toContainText('France');
});
