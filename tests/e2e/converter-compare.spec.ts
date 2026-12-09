import { expect, test } from '@playwright/test';

const MOCK_RATES_USD = {
  base: 'USD',
  rates: { USD: '1', INR: '84.25', EUR: '0.92', AED: '3.6725', GBP: '0.79' },
  currencies: {
    USD: 'United States Dollar',
    INR: 'Indian Rupee',
    EUR: 'Euro',
    AED: 'United Arab Emirates Dirham',
    GBP: 'British Pound Sterling',
  },
  provenance: {
    source: 'ExchangeRate-API (Open)',
    observation_date: '2026-12-06',
    freshness_status: 'LIVE',
  },
};

const MOCK_RATES_INR = {
  base: 'INR',
  rates: { INR: '1', USD: '0.011869', EUR: '0.01092', AED: '0.04359', GBP: '0.00938' },
  currencies: MOCK_RATES_USD.currencies,
  provenance: MOCK_RATES_USD.provenance,
};

const MOCK_RATES_EUR = {
  base: 'EUR',
  rates: { EUR: '1', USD: '1.086957', INR: '91.576', AED: '3.9918', GBP: '0.8587' },
  currencies: MOCK_RATES_USD.currencies,
  provenance: MOCK_RATES_USD.provenance,
};

function makeProfile(iso3: string) {
  const profiles: Record<string, unknown> = {
    IND: {
      iso3: 'IND',
      cca2: 'IN',
      name: 'India',
      official_name: 'Republic of India',
      capital: 'New Delhi',
      flag_svg: 'https://flagcdn.com/in.svg',
      region: 'Asia',
      subregion: 'Southern Asia',
      currency_code: 'INR',
      currency_name: 'Indian rupee',
      latlng: [20, 77],
      indicators: {
        gdp_usd: { value: 3900000000000, year: 2024, source: 'World Bank Open Data' },
        gdp_per_capita_usd: { value: 2700, year: 2024, source: 'World Bank Open Data' },
        inflation_pct: { value: 2.4, year: 2025, source: 'World Bank Open Data' },
        population: { value: 1440000000, year: 2024, source: 'World Bank Open Data' },
      },
      series_10y: {
        gdp_usd: [{ year: 2023, value: 3550000000000 }, { year: 2024, value: 3900000000000 }],
        gdp_per_capita_usd: [{ year: 2023, value: 2500 }, { year: 2024, value: 2700 }],
        inflation_pct: [{ year: 2024, value: 4.9 }, { year: 2025, value: 2.4 }],
        population: [{ year: 2023, value: 1428000000 }, { year: 2024, value: 1440000000 }],
      },
      provenance: {
        source: 'World Countries + World Bank Open Data',
        observation_date: '2026-12-06',
        freshness_status: 'CACHED',
      },
    },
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
      currency_name: 'United States dollar',
      latlng: [38, -97],
      indicators: {
        gdp_usd: { value: 28700000000000, year: 2024, source: 'World Bank Open Data' },
        gdp_per_capita_usd: { value: 85000, year: 2024, source: 'World Bank Open Data' },
        inflation_pct: { value: 2.9, year: 2024, source: 'World Bank Open Data' },
        population: { value: 336000000, year: 2024, source: 'World Bank Open Data' },
      },
      series_10y: {
        gdp_usd: [{ year: 2024, value: 28700000000000 }],
        gdp_per_capita_usd: [{ year: 2024, value: 85000 }],
        inflation_pct: [{ year: 2024, value: 2.9 }],
        population: [{ year: 2024, value: 336000000 }],
      },
      provenance: {
        source: 'World Countries + World Bank Open Data',
        observation_date: '2026-12-06',
        freshness_status: 'CACHED',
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
        gdp_usd: { value: 4500000000000, year: 2024, source: 'World Bank Open Data' },
        gdp_per_capita_usd: { value: 54000, year: 2024, source: 'World Bank Open Data' },
        inflation_pct: { value: 2.2, year: 2024, source: 'World Bank Open Data' },
        population: { value: 84000000, year: 2024, source: 'World Bank Open Data' },
      },
      series_10y: {
        gdp_usd: [{ year: 2024, value: 4500000000000 }],
        gdp_per_capita_usd: [{ year: 2024, value: 54000 }],
        inflation_pct: [{ year: 2024, value: 2.2 }],
        population: [{ year: 2024, value: 84000000 }],
      },
      provenance: {
        source: 'World Countries + World Bank Open Data',
        observation_date: '2026-12-06',
        freshness_status: 'CACHED',
      },
    },
    FRA: {
      iso3: 'FRA',
      cca2: 'FR',
      name: 'France',
      official_name: 'French Republic',
      capital: 'Paris',
      flag_svg: 'https://flagcdn.com/fr.svg',
      region: 'Europe',
      subregion: 'Western Europe',
      currency_code: 'EUR',
      currency_name: 'Euro',
      latlng: [46, 2],
      indicators: {
        gdp_usd: { value: 3100000000000, year: 2024, source: 'World Bank Open Data' },
        gdp_per_capita_usd: { value: 46000, year: 2024, source: 'World Bank Open Data' },
        inflation_pct: { value: 2.1, year: 2024, source: 'World Bank Open Data' },
        population: { value: 68000000, year: 2024, source: 'World Bank Open Data' },
      },
      series_10y: {
        gdp_usd: [{ year: 2024, value: 3100000000000 }],
        gdp_per_capita_usd: [{ year: 2024, value: 46000 }],
        inflation_pct: [{ year: 2024, value: 2.1 }],
        population: [{ year: 2024, value: 68000000 }],
      },
      provenance: {
        source: 'World Countries + World Bank Open Data',
        observation_date: '2026-12-06',
        freshness_status: 'LIVE',
      },
    },
  };
  return profiles[iso3] ?? profiles.IND;
}

test('Converter & Globe, 2D map country click, Country Drawer, and Compare Countries flows work end-to-end', async ({
  page,
}) => {
  await page.route('**/api/fx/rates**', async (route) => {
    const url = new URL(route.request().url());
    const base = (url.searchParams.get('base') ?? 'USD').toUpperCase();
    const payload =
      base === 'INR' ? MOCK_RATES_INR : base === 'EUR' ? MOCK_RATES_EUR : MOCK_RATES_USD;
    await route.fulfill({ json: payload });
  });

  await page.route('**/api/fx/history**', async (route) => {
    const url = new URL(route.request().url());
    const from = (url.searchParams.get('from') ?? 'USD').toUpperCase();
    const to = (url.searchParams.get('to') ?? 'INR').toUpperCase();
    const days = Number(url.searchParams.get('days') ?? '90');

    if (from === 'AED' || to === 'AED') {
      await route.fulfill({
        json: {
          from,
          to,
          days,
          supported: false,
          unavailable_reason: 'Historical chart unavailable for AED \u2014 spot rate only.',
          series: [],
          stats: null,
          provenance: {
            source: 'Frankfurter (ECB)',
            observation_date: null,
            freshness_status: 'UNAVAILABLE',
          },
        },
      });
      return;
    }

    await route.fulfill({
      json: {
        from,
        to,
        days,
        supported: true,
        unavailable_reason: null,
        series: [
          { date: '2026-11-20', rate: '83.90' },
          { date: '2026-11-25', rate: '84.10' },
          { date: '2026-12-01', rate: '84.05' },
          { date: '2026-12-06', rate: '84.25' },
        ],
        stats: {
          change_pct: '0.42',
          high: '84.25',
          low: '83.90',
          volatility_pct: '0.16',
        },
        provenance: {
          source: 'Frankfurter (ECB)',
          observation_date: '2026-12-06',
          freshness_status: 'HISTORICAL',
        },
      },
    });
  });

  await page.route('**/api/country/*', async (route) => {
    const iso3 = route.request().url().split('/').pop()?.toUpperCase() ?? 'IND';
    await route.fulfill({ json: makeProfile(iso3) });
  });

  await page.goto('/');

  // 1. Default USD -> INR calculation (100 * 84.25 = 8425.0000)
  await expect(page.getByTestId('fx-converted-output')).toContainText('8425.0000');

  // 1b. Two-way conversion: editing target (INR) updates source (USD) above and vice versa
  await expect(page.getByTestId('fx-to-amount-input')).toHaveValue('8425.0000');
  await page.getByTestId('fx-to-amount-input').fill('4212.5');
  await expect(page.getByTestId('fx-amount-input')).toHaveValue('50.0000');
  await page.getByTestId('fx-amount-input').fill('100');
  await expect(page.getByTestId('fx-to-amount-input')).toHaveValue('8425.0000');

  // 1c. Extreme digit string never breaks or overflows the converter card
  await page.getByTestId('fx-amount-input').fill('9'.repeat(60));
  await expect(page.getByTestId('fx-amount-input')).toHaveValue('9'.repeat(24));
  const noHorizontalOverflow = await page.evaluate(() => {
    const box = document.querySelector('[data-testid="fx-converted-output"]');
    const boxOk = box ? box.scrollWidth <= box.clientWidth + 1 : false;
    const pageOk = document.documentElement.scrollWidth <= window.innerWidth + 1;
    return boxOk && pageOk;
  });
  expect(noHorizontalOverflow).toBe(true);
  // 1d. Scientific notation / over-limit inputs are safely bounded without UI overflow
  await page.getByTestId('fx-amount-input').fill('1e300');
  await expect(page.getByTestId('fx-converted-output')).toContainText('1e18');
  await page.getByTestId('fx-amount-input').fill('100');
  await expect(page.getByTestId('fx-to-amount-input')).toHaveValue('8425.0000');

  // 2. Swap currencies (INR -> USD)
  await page.getByTestId('fx-swap-button').click();
  await expect(page.getByTestId('fx-converted-output')).toContainText('1.1869');

  // 3. Select unsupported AED and check honest historical notice
  await page.getByTestId('currency-select-to').click();
  await page.getByLabel('Search To currency').fill('AED');
  await page.getByRole('option', { name: /AED/ }).click();
  await expect(page.getByTestId('fx-history-unavailable')).toContainText(
    'Historical chart unavailable for this currency \u2014 spot rate only'
  );

  // 4. Ensure 2D map works (with IND, FRA & NOR present), click Germany (DEU), Set as From -> EUR, and open Country Drawer
  const flatMap = page.getByTestId('flat-map-fallback');
  if (!(await flatMap.isVisible())) {
    await page.getByTestId('toggle-map-mode').click();
  }
  await expect(flatMap).toBeVisible();
  await expect(page.getByTestId('map-country-IND')).toBeAttached();
  await expect(page.getByTestId('map-country-FRA')).toBeAttached();
  await expect(page.getByTestId('map-country-NOR')).toBeAttached();
  await page.getByTestId('map-country-DEU').click();

  const actionBar = page.getByTestId('globe-country-action-bar');
  await expect(actionBar).toContainText('Germany');
  await expect(actionBar).toContainText('EUR');
  await actionBar.getByRole('button', { name: 'Set as From' }).click();
  await expect(page.getByTestId('currency-select-from')).toContainText('EUR');

  await actionBar.getByRole('button', { name: 'View Country Info' }).click();
  const drawer = page.getByTestId('country-info-drawer');
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText('Federal Republic of Germany');
  await expect(drawer).toContainText('Berlin');
  await drawer.getByRole('button', { name: 'Close country drawer' }).click();
  await expect(drawer).toBeHidden();

  // 5. Switch to Compare Countries tab and verify side-by-side table
  await page.getByRole('button', { name: 'Compare Countries' }).click();
  const compareView = page.getByTestId('compare-countries-view');
  await expect(compareView).toBeVisible();
  await expect(compareView).toContainText('India');
  await expect(compareView).toContainText('United States');
  await expect(compareView).toContainText('Germany');
  await expect(compareView).toContainText('2.40% (2025)');
});
