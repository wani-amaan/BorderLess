import { expect, test } from '@playwright/test';

const MOCK_RATES_USD = {
  base: 'USD',
  rates: { USD: '1', INR: '84.25', EUR: '0.92' },
  currencies: {
    USD: 'United States Dollar',
    INR: 'Indian Rupee',
    EUR: 'Euro',
  },
  provenance: {
    source: 'ExchangeRate-API (Open)',
    observation_date: '2026-12-06',
    freshness_status: 'LIVE',
  },
};

test('Ask AI drawer sends grounded context, displays answers, and handles 429 rate limits', async ({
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
          { date: '2026-12-06', rate: '84.25' },
        ],
        stats: {
          change_pct: '0.18',
          high: '84.40',
          low: '83.95',
          volatility_pct: '0.21',
        },
        provenance: {
          source: 'Frankfurter (ECB)',
          observation_date: '2026-12-06',
          freshness_status: 'LIVE',
        },
      },
    });
  });

  let callCount = 0;
  await page.route('**/api/ai', async (route) => {
    callCount += 1;
    const reqBody = route.request().postDataJSON() as {
      prompt?: string;
      active_context?: { from_currency?: string; to_currency?: string };
    };

    expect(reqBody.active_context?.from_currency).toBe('USD');
    expect(reqBody.active_context?.to_currency).toBe('INR');

    if (callCount === 1) {
      await route.fulfill({
        status: 200,
        json: {
          answer:
            'Interest-rate differentials, capital flows, and domestic inflation expectations commonly influence USD/INR.',
          provider_used: 'gemini',
          remaining_requests: 9,
          provenance_note:
            'Educational macro commentary only — not financial advice.',
        },
      });
      return;
    }

    await route.fulfill({
      status: 429,
      json: {
        error:
          'Hourly limit reached (10 questions/hour). Please try again later.',
      },
    });
  });

  await page.goto('/');

  // Open Ask AI drawer while keeping Converter visible underneath
  await page.getByTestId('open-ask-ai').click();
  const drawer = page.getByTestId('ask-ai-drawer');
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText('USD → INR');
  await expect(page.getByTestId('currency-select-from')).toBeAttached();

  // Ask a question -> expect Gemini response and quota count
  const input = drawer.getByLabel('Ask AI question');
  await input.fill('What drives USD/INR over time?');
  await drawer.getByTestId('ask-ai-submit').click();

  await expect(drawer.getByTestId('ask-ai-answer')).toContainText(
    'Interest-rate differentials'
  );
  await expect(drawer.getByTestId('ask-ai-answer')).toContainText('gemini');
  await expect(drawer.getByTestId('ask-ai-remaining')).toContainText(
    '9 left this hour'
  );

  // Next request hits 429 -> expect friendly limit banner
  await input.fill('One more question');
  await drawer.getByTestId('ask-ai-submit').click();
  await expect(drawer.getByTestId('ask-ai-error')).toContainText(
    'Hourly limit reached'
  );
  await expect(drawer.getByTestId('ask-ai-remaining')).toContainText(
    '0 left this hour'
  );

  // Close drawer cleanly
  await drawer.getByLabel('Close Ask AI drawer').click();
  await expect(drawer).toBeHidden();
});
test.describe('Mobile viewport (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('renders 2D map fallback and Ask AI drawer without horizontal overflow', async ({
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
          series: [{ date: '2026-12-06', rate: '84.25' }],
          stats: {
            change_pct: '0.00',
            high: '84.25',
            low: '84.25',
            volatility_pct: '0.00',
          },
          provenance: {
            source: 'Frankfurter (ECB)',
            observation_date: '2026-12-06',
            freshness_status: 'LIVE',
          },
        },
      });
    });

    await page.goto('/');
    await expect(page.getByTestId('flat-map-fallback')).toBeVisible();
    await expect(page.getByTestId('currency-select-from')).toBeVisible();

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflowPx).toBeLessThanOrEqual(2);

    await page.getByTestId('open-ask-ai').click();
    const drawer = page.getByTestId('ask-ai-drawer');
    await expect(drawer).toBeVisible();
    await drawer.getByLabel('Close Ask AI drawer').click();
    await expect(drawer).toBeHidden();
  });
});
