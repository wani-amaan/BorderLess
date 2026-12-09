import { expect, test } from '@playwright/test';

const MOCK_RATES_USD = {
  base: 'USD',
  rates: { USD: '1', INR: '84.25', EUR: '0.92', BRL: '5.80', CNY: '7.25' },
  currencies: {
    USD: 'United States Dollar',
    INR: 'Indian Rupee',
    EUR: 'Euro',
    BRL: 'Brazilian Real',
    CNY: 'Chinese Yuan',
  },
  provenance: {
    source: 'ExchangeRate-API (Open)',
    observation_date: '2026-12-09',
    freshness_status: 'LIVE',
  },
};

test('Blocs & Currency Zones appear strictly on Leaders & Banks with member names and HQ pins', async ({
  page,
}) => {
  await page.route('**/api/fx/rates**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_RATES_USD),
    });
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
        stats: {
          change_pct: '0.42',
          high: '84.50',
          low: '83.70',
          volatility_pct: '0.18',
        },
        series: [{ date: '2026-12-09', rate: '84.25' }],
        provenance: {
          source: 'Frankfurter (ECB)',
          observation_date: '2026-12-09',
          freshness_status: 'LIVE',
        },
      }),
    });
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  // 1. Converter & Globe stays clean — NO Blocs & Zones dropdown or banner
  await expect(page.getByTestId('zone-selector-trigger')).toHaveCount(0);
  await expect(page.getByTestId('active-zone-banner')).toHaveCount(0);

  // 2. Switch to Leaders & Banks -> Blocs & Zones dropdown appears
  await page.getByRole('button', { name: /Leaders & Banks/i }).click();
  await expect(page.getByTestId('zone-selector-trigger')).toBeVisible();

  // Switch to 2D Map so SVG polygons, country names, and HQ markers are directly inspectable
  const toggleBtn = page.getByTestId('toggle-map-mode');
  if ((await toggleBtn.textContent())?.includes('2D Map')) {
    await toggleBtn.click();
  }
  await expect(page.getByTestId('flat-map-fallback')).toBeVisible();

  // 3. Open dropdown, verify expanded blocs & currency zones, search & select EU
  await page.getByTestId('zone-selector-trigger').click();
  const menu = page.getByTestId('zone-selector-menu');
  await expect(menu).toBeVisible();
  await expect(menu).toContainText('NATO');
  await expect(menu).toContainText('OPEC');
  await expect(menu).toContainText('INR Area');

  await page.getByTestId('zone-search-input').fill('European Union');
  await page.getByTestId('zone-option-EU').click();

  // Banner shows HQ & Founded year; map renders member country names + HQ marker
  const banner = page.getByTestId('active-zone-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('Est. 1993');
  await expect(banner).toContainText('Brussels');

  await expect(page.getByTestId('map-zone-country-labels')).toBeVisible();
  await expect(page.getByTestId('map-zone-label-FRA')).toContainText('France');
  await expect(page.getByTestId('map-zone-label-DEU')).toContainText('Germany');
  await expect(page.getByTestId('map-hq-marker')).toContainText('HQ: Brussels');

  // Expanding Members strip lists country names
  await page.getByTestId('toggle-zone-members').click();
  await expect(page.getByTestId('active-zone-members-panel')).toContainText('France');

  // Switching back to Converter & Globe keeps Converter map free of bloc banners/labels
  await page.getByRole('button', { name: /Converter & Globe/i }).click();
  await expect(page.getByTestId('zone-selector-trigger')).toHaveCount(0);
  await expect(page.getByTestId('active-zone-banner')).toHaveCount(0);
  await expect(page.getByTestId('map-zone-country-labels')).toHaveCount(0);

  // 4. Powers & Blocs "Highlight on Map" routes to Leaders & Banks (not Converter)
  await page.getByRole('button', { name: /Powers & Blocs/i }).click();
  await expect(page.getByTestId('bloc-card-NATO')).toBeVisible();
  await expect(page.getByTestId('currency-zone-card-USD_ZONE')).toBeVisible();
  await expect(page.getByTestId('currency-zone-card-INR_PEG')).toBeVisible();

  await page.getByTestId('highlight-zone-INR_PEG').click();

  // Confirm we landed on Leaders & Banks with INR Area highlighted + Mumbai RBI HQ marker
  await expect(page.getByTestId('zone-selector-trigger')).toBeVisible();
  await expect(page.getByTestId('active-zone-banner')).toContainText('INR Pegged');
  await expect(page.getByTestId('map-zone-label-IND')).toContainText('India');
  await expect(page.getByTestId('map-zone-label-BTN')).toContainText('Bhutan');
  await expect(page.getByTestId('map-zone-label-NPL')).toContainText('Nepal');
  await expect(page.getByTestId('map-hq-marker')).toContainText('HQ: Mumbai');
});
