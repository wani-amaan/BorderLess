import { expect, test } from '@playwright/test';

const MOCK_RATES_USD = {
  base: 'USD',
  rates: { USD: '1', INR: '84.25', EUR: '0.92', KPW: '900' },
  currencies: {
    USD: 'United States Dollar',
    INR: 'Indian Rupee',
    EUR: 'Euro',
    KPW: 'North Korean Won',
  },
  provenance: {
    source: 'ExchangeRate-API (Open)',
    observation_date: '2026-12-09',
    freshness_status: 'LIVE',
  },
};

function mockProfile(iso3: string) {
  if (iso3 === 'PRK') {
    return {
      iso3: 'PRK',
      cca2: 'KP',
      name: 'North Korea',
      official_name: "Democratic People's Republic of Korea",
      capital: 'Pyongyang',
      flag_svg: 'https://flagcdn.com/kp.svg',
      region: 'Asia',
      subregion: 'Eastern Asia',
      currency_code: 'KPW',
      currency_name: 'North Korean won',
      latlng: [40, 127],
      indicators: {
        gdp_usd: { value: null, year: null, source: 'World Bank' },
        gdp_per_capita_usd: { value: null, year: null, source: 'World Bank' },
        inflation_pct: { value: null, year: null, source: 'World Bank' },
        population: { value: 26160821, year: 2024, source: 'World Bank' },
      },
      series_10y: { gdp_usd: [], gdp_per_capita_usd: [], inflation_pct: [], population: [] },
      provenance: { source: 'World Countries', observation_date: '2026-12-09', freshness_status: 'LIVE' },
    };
  }
  return {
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
      gdp_usd: { value: 3912686000000, year: 2024, source: 'World Bank' },
      gdp_per_capita_usd: { value: 2696, year: 2024, source: 'World Bank' },
      inflation_pct: { value: 4.95, year: 2024, source: 'World Bank' },
      population: { value: 1450935791, year: 2024, source: 'World Bank' },
    },
    series_10y: {
      gdp_usd: [{ year: 2024, value: 3912686000000 }],
      gdp_per_capita_usd: [{ year: 2024, value: 2696 }],
      inflation_pct: [{ year: 2024, value: 4.95 }],
      population: [{ year: 2024, value: 1450935791 }],
    },
    provenance: { source: 'World Countries + World Bank', observation_date: '2026-12-09', freshness_status: 'LIVE' },
  };
}

function mockGovernance(iso3: string) {
  return {
    iso3,
    head_of_state: iso3 === 'PRK' ? 'Kim Jong Un' : 'Droupadi Murmu',
    head_of_government: iso3 === 'PRK' ? 'Pak Thae-song' : 'Narendra Modi',
    central_bank: iso3 === 'PRK' ? 'Central Bank of the DPRK' : 'Reserve Bank of India',
    government_url: 'https://www.india.gov.in/',
    head_of_state_office_url: 'https://presidentofindia.gov.in/',
    head_of_government_office_url: 'https://www.pmindia.gov.in/',
    central_bank_url: 'https://www.rbi.org.in/',
    provenance: {
      source: 'Wikidata SPARQL + Wikipedia Infobox + Official Institutional Directory',
      observation_date: '2026-12-09',
      freshness_status: 'LIVE',
    },
  };
}

async function stubApis(page: import('@playwright/test').Page) {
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
        stats: { change_pct: '0.42', high: '84.50', low: '83.70', volatility_pct: '0.18' },
        series: [{ date: '2026-12-08', rate: '84.10' }, { date: '2026-12-09', rate: '84.25' }],
        provenance: { source: 'Frankfurter (ECB)', observation_date: '2026-12-09', freshness_status: 'LIVE' },
      }),
    });
  });
  await page.route('**/api/country/*/governance', async (route) => {
    const match = /\/api\/country\/([A-Za-z]{3})\/governance/.exec(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockGovernance((match?.[1] ?? 'IND').toUpperCase())),
    });
  });
  await page.route('**/api/country/*', async (route) => {
    const match = /\/api\/country\/([A-Za-z]{3})$/.exec(route.request().url().split('?')[0]);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockProfile((match?.[1] ?? 'IND').toUpperCase())),
    });
  });
}

test('Country Info drawer & Leaders HUD close buttons stay visible across mobile portrait, landscape, and window resize', async ({ page }) => {
  await stubApis(page);

  // 1. Mobile Portrait (375x667)
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');

  const noOverflowPortrait = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1
  );
  expect(noOverflowPortrait).toBe(true);

  await page.getByRole('button', { name: /Info: India/i }).click();
  const drawer = page.getByTestId('country-info-drawer');
  await expect(drawer).toBeVisible();

  const closeDrawerBtn = page.getByLabel('Close country drawer');
  await expect(closeDrawerBtn).toBeVisible();
  const drawerBox = await closeDrawerBtn.boundingBox();
  expect(drawerBox).not.toBeNull();
  expect(drawerBox!.y).toBeGreaterThanOrEqual(0);
  expect(drawerBox!.y + drawerBox!.height).toBeLessThanOrEqual(667);

  // Bounded sheet leaves space at top on portrait phones
  const asideBox = await drawer.locator('aside').boundingBox();
  expect(asideBox).not.toBeNull();
  expect(asideBox!.y).toBeGreaterThan(20);

  await closeDrawerBtn.click();
  await expect(drawer).toHaveCount(0);

  // Leaders & Banks popup in mobile portrait with long official name + official links
  await page.getByRole('button', { name: /Leaders & Banks/i }).click();
  const searchBox = page.getByLabel('Jump to country on Leaders & Banks atlas');
  await searchBox.fill('PRK');
  await page.getByRole('button', { name: /PRK/i }).first().click();

  const hud = page.getByTestId('governance-hud-card');
  await expect(hud).toBeVisible();
  await expect(hud).toContainText("Democratic People's Republic of Korea");
  await expect(hud).toContainText('Pyongyang');

  const closeHudBtn = page.getByLabel('Close governance card');
  await expect(closeHudBtn).toBeVisible();
  const hudCloseBox = await closeHudBtn.boundingBox();
  expect(hudCloseBox).not.toBeNull();
  expect(hudCloseBox!.y).toBeGreaterThanOrEqual(0);
  await closeHudBtn.click();
  await expect(hud).toHaveCount(0);

  // 2. Mobile Landscape (667x375)
  await page.setViewportSize({ width: 667, height: 375 });
  await searchBox.fill('IND');
  await page.getByRole('button', { name: /IND/i }).first().click();
  await expect(hud).toBeVisible();
  const hudCloseLandscape = await closeHudBtn.boundingBox();
  expect(hudCloseLandscape).not.toBeNull();
  expect(hudCloseLandscape!.y).toBeGreaterThanOrEqual(0);
  expect(hudCloseLandscape!.y + hudCloseLandscape!.height).toBeLessThanOrEqual(375);

  const noOverflowLandscape = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1
  );
  expect(noOverflowLandscape).toBe(true);

  // 3. Desktop -> Mobile Window Mode resize (1280x800 -> 420x740)
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.setViewportSize({ width: 420, height: 740 });
  await expect(page.getByTestId('flat-map-fallback')).toBeVisible();
  const noOverflowNarrowWin = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1
  );
  expect(noOverflowNarrowWin).toBe(true);
});
