import { MAP_OVERLAY_ZONES, getMapOverlayZone } from '@/lib/data/officialSources';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getCountry } from '@/app/api/country/[iso3]/route';
import { GET as getGovernance } from '@/app/api/country/[iso3]/governance/route';
import { GET as getCorrelations } from '@/app/api/fx/correlations/route';
import { GET as getHistory } from '@/app/api/fx/history/route';
import { GET as getRates } from '@/app/api/fx/rates/route';
import { GET as getInstitutions } from '@/app/api/institutions/route';
import { getSupabaseAdmin } from '@/lib/db/supabase';
import {
  CorrelationsResponseSchema,
  CountryGovernanceResponseSchema,
  CountryProfileResponseSchema,
  FxHistoryResponseSchema,
  FxRatesResponseSchema,
  InstitutionsDashboardResponseSchema,
} from '@/lib/schemas';

vi.mock('@/lib/db/supabase', () => ({
  getSupabaseAdmin: vi.fn(() => null),
}));

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('API routes integration', () => {
  beforeEach(() => {
    vi.mocked(getSupabaseAdmin).mockReturnValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('GET /api/fx/rates rejects invalid base and falls back to Fawaz API on primary failure', async () => {
    const badReq = new NextRequest('http://localhost:3000/api/fx/rates?base=12AB');
    const badRes = await getRates(badReq);
    expect(badRes.status).toBe(400);

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('open.er-api.com')) {
        return makeJsonResponse({ result: 'error' }, 503);
      }
      if (url.includes('currency-api')) {
        return makeJsonResponse({
          date: '2026-12-06',
          usd: { usd: 1, inr: 84.25, eur: 0.92 },
        });
      }
      return makeJsonResponse({}, 404);
    });
    vi.stubGlobal('fetch', fetchMock);

    const okReq = new NextRequest('http://localhost:3000/api/fx/rates?base=USD');
    const okRes = await getRates(okReq);
    expect(okRes.status).toBe(200);

    const json = await okRes.json();
    const parsed = FxRatesResponseSchema.safeParse(json);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.rates.INR).toBe('84.25');
      expect(parsed.data.provenance.source).toBe('Fawazahmed0 Currency API');
      expect(parsed.data.provenance.freshness_status).toBe('LIVE');
    }
  });

  it('GET /api/fx/rates falls back to Frankfurter ECB when Open ER and Fawaz both fail', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('api.frankfurter.dev')) {
          return makeJsonResponse({
            base: 'USD',
            date: '2026-12-05',
            rates: { EUR: 0.94, INR: 84.4 },
          });
        }
        return makeJsonResponse({ error: 'down' }, 503);
      })
    );

    const res = await getRates(new NextRequest('http://localhost:3000/api/fx/rates?base=USD'));
    expect(res.status).toBe(200);
    const parsed = FxRatesResponseSchema.parse(await res.json());
    expect(parsed.provenance.source).toBe('Frankfurter (ECB)');
    expect(parsed.rates.EUR).toBe('0.94');
  });

  it('GET /api/fx/rates serves CACHED response from Supabase without upstream fetch', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: {
        rates: {
          rates: { USD: '1', INR: '84.10' },
          currencies: { USD: 'US Dollar', INR: 'Indian Rupee' },
        },
        source: 'ExchangeRate-API (Open)',
        observation_date: '2026-12-06',
        expires_at: new Date(Date.now() + 60_000).toISOString(),
      },
    });
    const eq = vi.fn(() => ({ maybeSingle }));
    const select = vi.fn(() => ({ eq }));
    const from = vi.fn(() => ({ select }));

    vi.mocked(getSupabaseAdmin).mockReturnValue({ from } as never);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const res = await getRates(new NextRequest('http://localhost:3000/api/fx/rates?base=USD'));
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();

    const json = await res.json();
    expect(json.provenance.freshness_status).toBe('CACHED');
    expect(json.rates.INR).toBe('84.10');
  });

  it('GET /api/fx/history handles from===to, unsupported non-ECB currency, and invalid days', async () => {
    const badRes = await getHistory(
      new NextRequest('http://localhost:3000/api/fx/history?from=USD&to=INR&days=45')
    );
    expect(badRes.status).toBe(400);

    const sameRes = await getHistory(
      new NextRequest('http://localhost:3000/api/fx/history?from=USD&to=USD&days=90')
    );
    expect(sameRes.status).toBe(200);
    const sameJson = FxHistoryResponseSchema.parse(await sameRes.json());
    expect(sameJson.supported).toBe(true);
    expect(sameJson.series[0]?.rate).toBe('1');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => makeJsonResponse({ USD: 'US Dollar', EUR: 'Euro', INR: 'Indian Rupee' }))
    );
    const unsupportedRes = await getHistory(
      new NextRequest('http://localhost:3000/api/fx/history?from=USD&to=AED&days=90')
    );
    expect(unsupportedRes.status).toBe(200);
    const unsupportedJson = FxHistoryResponseSchema.parse(await unsupportedRes.json());
    expect(unsupportedJson.supported).toBe(false);
    expect(unsupportedJson.provenance.freshness_status).toBe('UNAVAILABLE');
    expect(unsupportedJson.unavailable_reason).toContain('AED');
  });

  it('GET /api/fx/correlations validates days and computes correlations on ECB series', async () => {
    const badRes = await getCorrelations(
      new NextRequest('http://localhost:3000/api/fx/correlations?base=USD&days=7')
    );
    expect(badRes.status).toBe(400);

    const dates = Array.from({ length: 18 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
    const ratesByDate: Record<string, Record<string, number>> = {};
    dates.forEach((d, idx) => {
      ratesByDate[d] = {
        USD: 1.05 + (idx % 3) * 0.01 + idx * 0.002,
        GBP: 0.85 + (idx % 3) * 0.008 + idx * 0.001,
        INR: 88 + (idx % 2) * 0.4 + idx * 0.05,
      };
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/currencies')) {
          return makeJsonResponse({ USD: 'US Dollar', EUR: 'Euro', GBP: 'British Pound', INR: 'Indian Rupee' });
        }
        return makeJsonResponse({ rates: ratesByDate });
      })
    );

    const res = await getCorrelations(
      new NextRequest('http://localhost:3000/api/fx/correlations?base=USD&days=30')
    );
    expect(res.status).toBe(200);
    const parsed = CorrelationsResponseSchema.safeParse(await res.json());
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.supported).toBe(true);
      expect(parsed.data.pairs.length).toBeGreaterThan(0);
    }
  });

  it('GET /api/country/[iso3] and /governance validate ISO3, map World Bank + IMF fallback, and normalize Wikidata', async () => {
    const badCountry = await getCountry(new NextRequest('http://localhost:3000/api/country/12'), {
      params: Promise.resolve({ iso3: '12' }),
    });
    expect(badCountry.status).toBe(400);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('world-countries')) {
          return makeJsonResponse([
            {
              name: { common: 'United States', official: 'United States of America' },
              cca3: 'USA',
              cca2: 'US',
              capital: ['Washington, D.C.'],
              currencies: { USD: { name: 'United States dollar' } },
              latlng: [38, -97],
              region: 'Americas',
              subregion: 'North America',
            },
            {
              name: { common: 'India', official: 'Republic of India' },
              cca3: 'IND',
              cca2: 'IN',
              capital: ['New Delhi'],
              currencies: { INR: { name: 'Indian rupee' } },
              latlng: [20, 77],
              region: 'Asia',
              subregion: 'Southern Asia',
            },
          ]);
        }
        if (url.includes('api.worldbank.org') && url.includes('/IND/indicator/FP.CPI.TOTL.ZG')) {
          return makeJsonResponse([{ page: 1 }, [{ date: '2025', value: null }]]);
        }
        if (url.includes('imf.org/external/datamapper/api/v1/PCPIPCH/IND')) {
          return makeJsonResponse({
            values: { PCPIPCH: { IND: { '2024': 4.7 } } },
          });
        }
        if (url.includes('api.worldbank.org')) {
          return makeJsonResponse([
            { page: 1 },
            [
              { date: '2025', value: null },
              { date: '2024', value: 2.9 },
            ],
          ]);
        }
        if (url.includes('query.wikidata.org')) {
          return makeJsonResponse({
            results: {
              bindings: [
                {
                  headStateLabel: { value: 'Donald Trump' },
                  headGovLabel: { value: 'Donald Trump' },
                  centralBankLabel: { value: 'Federal Reserve System' },
                  governmentUrl: { value: 'https://www.usa.gov/' },
                  headStateOfficeUrl: { value: 'https://www.whitehouse.gov/' },
                  centralBankUrl: { value: 'https://www.federalreserve.gov/' },
                },
              ],
            },
          });
        }
        return makeJsonResponse({}, 404);
      })
    );

    const countryRes = await getCountry(
      new NextRequest('http://localhost:3000/api/country/USA'),
      { params: Promise.resolve({ iso3: 'USA' }) }
    );
    expect(countryRes.status).toBe(200);
    const countryData = CountryProfileResponseSchema.parse(await countryRes.json());
    expect(countryData.indicators.inflation_pct.year).toBe(2024);
    expect(countryData.indicators.inflation_pct.value).toBe(2.9);

    const indiaRes = await getCountry(
      new NextRequest('http://localhost:3000/api/country/IND'),
      { params: Promise.resolve({ iso3: 'IND' }) }
    );
    expect(indiaRes.status).toBe(200);
    const indiaData = CountryProfileResponseSchema.parse(await indiaRes.json());
    expect(indiaData.indicators.inflation_pct.value).toBe(4.7);
    expect(indiaData.indicators.inflation_pct.source).toBe('IMF DataMapper');

    const govRes = await getGovernance(
      new NextRequest('http://localhost:3000/api/country/USA/governance'),
      { params: Promise.resolve({ iso3: 'USA' }) }
    );
    expect(govRes.status).toBe(200);
    const govData = CountryGovernanceResponseSchema.parse(await govRes.json());
    expect(govData.head_of_government).toBe('Same as Head of State');
    expect(govData.central_bank).toBe('Federal Reserve System');
    expect(govData.head_of_state_office_url).toBe('https://www.whitehouse.gov/');
    expect(govData.central_bank_url).toBe('https://www.federalreserve.gov/');
  });

  it('GET /api/institutions aggregates major powers, blocs (EU, ASEAN, BRICS+), and UN/ICJ portals', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('open.er-api.com')) {
          return makeJsonResponse({
            result: 'success',
            time_last_update_unix: 1796600000,
            rates: { USD: 1, INR: 84.5, EUR: 0.92, CNY: 7.2, GBP: 0.78, JPY: 151.2 },
          });
        }
        if (url.includes('world-countries')) {
          return makeJsonResponse([
            {
              name: { common: 'India', official: 'Republic of India' },
              cca3: 'IND',
              cca2: 'IN',
              capital: ['New Delhi'],
              currencies: { INR: { name: 'Indian rupee' } },
              latlng: [20, 77],
            },
            {
              name: { common: 'United States', official: 'United States of America' },
              cca3: 'USA',
              cca2: 'US',
              capital: ['Washington, D.C.'],
              currencies: { USD: { name: 'United States dollar' } },
              latlng: [38, -97],
            },
          ]);
        }
        if (url.includes('api.worldbank.org')) {
          return makeJsonResponse([{ page: 1 }, [{ date: '2024', value: 1234.5 }]]);
        }
        if (url.includes('query.wikidata.org')) {
          return makeJsonResponse({ results: { bindings: [] } });
        }
        return makeJsonResponse({}, 404);
      })
    );

    const res = await getInstitutions();
    expect(res.status).toBe(200);
    const data = InstitutionsDashboardResponseSchema.parse(await res.json());

    const india = data.powers.find((p) => p.iso3 === 'IND');
    expect(india).toBeDefined();
    expect(india?.official_links.some((l) => l.url === 'https://www.rbi.org.in/')).toBe(true);
    expect(india?.rate_per_usd).toBe('84.5');

    expect(data.blocs.some((b) => b.id === 'EU')).toBe(true);
    expect(data.blocs.some((b) => b.id === 'ASEAN')).toBe(true);
    expect(data.blocs.some((b) => b.id === 'BRICS')).toBe(true);
    expect(data.global_institutions.some((g) => g.id === 'UN')).toBe(true);
    expect(data.global_institutions.some((g) => g.id === 'ICJ')).toBe(true);
  });

  it('GET /api/country/[iso3]/governance falls back to Wikipedia Infobox + Currency Authority when Wikidata SPARQL fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('query.wikidata.org')) {
          return makeJsonResponse({ error: 'throttled' }, 503);
        }
        if (url.includes('en.wikipedia.org') && url.includes('titles=Madagascar')) {
          return makeJsonResponse({
            query: {
              pages: {
                '19372': {
                  fullurl: 'https://en.wikipedia.org/wiki/Madagascar',
                  pageprops: { wikibase_item: 'Q1019' },
                  revisions: [
                    {
                      slots: {
                        main: {
                          '*': [
                            '{{Infobox country',
                            '| leader_title1 = [[List of Presidents of Madagascar|President]]',
                            '| leader_name1 = [[Michael Randrianirina]]<ref>{{cite news|url=https://example.com}}</ref>',
                            '| leader_title2 = [[Prime Minister of Madagascar|Prime Minister]]',
                            '| leader_name2 = [[Mamitiana Rajaonarison]]',
                            '| currency = [[Malagasy ariary|Ariary]]',
                            '}}',
                          ].join('\n'),
                        },
                      },
                    },
                  ],
                },
              },
            },
          });
        }
        if (url.includes('en.wikipedia.org') && url.includes('Malagasy%20ariary')) {
          return makeJsonResponse({
            query: {
              pages: {
                '5001': {
                  revisions: [
                    {
                      slots: {
                        main: {
                          '*': [
                            '{{Infobox currency',
                            '| issuing_authority = [[Central Bank of Madagascar|Banky Foiben\u0027i Madagasikara]]',
                            '| issuing_authority_website = {{URL|https://www.banky-foibe.mg/}}',
                            '}}',
                          ].join('\n'),
                        },
                      },
                    },
                  ],
                },
              },
            },
          });
        }
        return makeJsonResponse({}, 404);
      })
    );

    const res = await getGovernance(
      new NextRequest('http://localhost:3000/api/country/MDG/governance'),
      { params: Promise.resolve({ iso3: 'MDG' }) }
    );
    expect(res.status).toBe(200);
    const gov = CountryGovernanceResponseSchema.parse(await res.json());
    expect(gov.head_of_state).toBe('Michael Randrianirina');
    expect(gov.head_of_government).toBe('Mamitiana Rajaonarison');
    expect(gov.central_bank).toBe('Central Bank of Madagascar');
    expect(gov.central_bank_url).toBe('https://www.banky-foibe.mg/');
    expect(gov.provenance.freshness_status).toBe('LIVE');
    expect(gov.provenance.source).toContain('Wikipedia Infobox');
  });

  it('provides full 27-state EU, 54-state AU, BRICS+ members and currency zone map overlays', () => {
    const eu = getMapOverlayZone('EU');
    const au = getMapOverlayZone('AU');
    const brics = getMapOverlayZone('BRICS');
    const eurozone = getMapOverlayZone('EUROZONE');
    const cfa = getMapOverlayZone('CFA');
    const gcc = getMapOverlayZone('GCC');

    expect(MAP_OVERLAY_ZONES.length).toBeGreaterThanOrEqual(10);
    expect(eu?.memberIso3s).toHaveLength(27);
    expect(eu?.memberIso3s).toEqual(expect.arrayContaining(['DEU', 'FRA', 'BGR', 'SWE', 'POL']));
    expect(au?.memberIso3s).toHaveLength(54);
    expect(brics?.memberIso3s).toEqual(expect.arrayContaining(['IND', 'CHN', 'BRA', 'IDN']));
    expect(eurozone?.memberIso3s).toHaveLength(21);
    expect(cfa?.memberIso3s).toHaveLength(14);
    expect(gcc?.memberIso3s).toHaveLength(6);
  });
});
