import { NextResponse } from 'next/server';
import { fetchCountryProfile } from '@/lib/adapters/countryMacro';
import { fetchLiveSpotRates } from '@/lib/adapters/fxRates';
import { fetchCountryGovernance } from '@/lib/adapters/wikidata';
import {
  CURRENCY_ZONE_RECORDS,
  GLOBAL_INSTITUTIONS,
  MAJOR_POWER_ISO3S,
  REGIONAL_BLOCS,
  getOfficialCountryRecord,
} from '@/lib/data/officialSources';
import {
  type InstitutionsDashboardResponse,
  InstitutionsDashboardResponseSchema,
  type PowerSummary,
} from '@/lib/schemas';

export const dynamic = 'force-dynamic';

let cachedDashboard: {
  payload: InstitutionsDashboardResponse;
  expiresAt: number;
} | null = null;

export async function GET() {
  if (
    process.env.NODE_ENV !== 'test' &&
    cachedDashboard &&
    Date.now() < cachedDashboard.expiresAt
  ) {
    return NextResponse.json(
      InstitutionsDashboardResponseSchema.parse({
        ...cachedDashboard.payload,
        provenance: {
          ...cachedDashboard.payload.provenance,
          freshness_status: 'CACHED',
        },
      }),
      { status: 200 }
    );
  }

  let fxRates: Record<string, string> = {};
  let fxSource = 'ExchangeRate-API (Open) / Fawazahmed0 / ECB';
  let fxDate: string | null = new Date().toISOString().slice(0, 10);

  try {
    const spot = await fetchLiveSpotRates('USD');
    fxRates = spot.rates;
    fxSource = spot.provenance.source;
    fxDate = spot.provenance.observation_date;
  } catch {
    // Continue with null rates if all FX providers fail temporarily
  }

  const powerResults = await Promise.all(
    MAJOR_POWER_ISO3S.map(async (iso3): Promise<PowerSummary | null> => {
      const official = getOfficialCountryRecord(iso3);
      const [profileRes, govRes] = await Promise.allSettled([
        fetchCountryProfile(iso3),
        iso3 === 'EUU'
          ? Promise.resolve(null)
          : fetchCountryGovernance(iso3),
      ]);

      const profile = profileRes.status === 'fulfilled' ? profileRes.value : null;
      const gov = govRes.status === 'fulfilled' ? govRes.value : null;

      if (!profile && !official) {
        return null;
      }

      const currencyCode =
        profile?.currency_code ?? (iso3 === 'EUU' ? 'EUR' : null);
      const ratePerUsd =
        currencyCode === 'USD'
          ? '1'
          : currencyCode && fxRates[currencyCode]
          ? fxRates[currencyCode]
          : null;

      return {
        iso3,
        name: profile?.name ?? (iso3 === 'EUU' ? 'European Union' : iso3),
        official_name:
          profile?.official_name ?? (iso3 === 'EUU' ? 'European Union' : iso3),
        capital: profile?.capital ?? 'N/A',
        flag_svg: profile?.flag_svg ?? '',
        role_summary: official?.roleSummary ?? 'Major Global Economy',
        currency_code: currencyCode,
        rate_per_usd: ratePerUsd,
        central_bank:
          gov?.central_bank && gov.central_bank !== 'Not listed in Wikidata'
            ? gov.central_bank
            : official?.centralBankName ?? 'N/A',
        head_of_state:
          iso3 === 'EUU'
            ? 'European Council Presidency'
            : gov?.head_of_state ?? 'Not listed in Wikidata',
        head_of_government:
          iso3 === 'EUU'
            ? 'European Commission'
            : gov?.head_of_government ?? 'Not listed in Wikidata',
        indicators: profile?.indicators ?? {
          gdp_usd: { value: null, year: null, source: 'Unavailable' },
          gdp_per_capita_usd: { value: null, year: null, source: 'Unavailable' },
          inflation_pct: { value: null, year: null, source: 'Unavailable' },
          population: { value: null, year: null, source: 'Unavailable' },
        },
        official_links: official?.extraPortals ?? [],
        macro_source: profile?.provenance.source ?? 'Official Institutional Directory',
      };
    })
  );

  const powers = powerResults.filter((p): p is PowerSummary => p !== null);
  const euPower = powers.find((p) => p.iso3 === 'EUU');

  const blocs = REGIONAL_BLOCS.map((bloc) => ({
    id: bloc.id,
    name: bloc.name,
    short_name: bloc.shortName,
    headquarters: bloc.headquarters,
    founded_year: bloc.foundedYear,
    mandate_focus: bloc.mandateFocus,
    hq_coords: bloc.hqCoords,
    summary: bloc.summary,
    primary_currency: bloc.primaryCurrency ?? null,
    primary_rate_per_usd: bloc.primaryCurrency
      ? fxRates[bloc.primaryCurrency] ?? null
      : null,
    member_iso3s: bloc.memberIso3s,
    member_currencies: bloc.memberCurrencies.map((code) => ({
      code,
      rate_per_usd: code === 'USD' ? '1' : fxRates[code] ?? null,
    })),
    macro_aggregate:
      bloc.macroIso3 === 'EUU' && euPower ? euPower.indicators : null,
    official_links: bloc.officialLinks,
  }));

  const currencyZones = CURRENCY_ZONE_RECORDS.map((cz) => ({
    id: cz.id,
    name: cz.name,
    short_name: cz.shortName,
    headquarters: cz.headquarters,
    founded_year: cz.foundedYear,
    mandate_focus: cz.mandateFocus,
    hq_coords: cz.hqCoords,
    currency_label: cz.currencyLabel,
    description: cz.description,
    swatch_class: cz.swatchClass,
    member_iso3s: cz.memberIso3s,
    member_currencies: cz.keyCurrencies.map((code) => ({
      code,
      rate_per_usd: code === 'USD' ? '1' : fxRates[code] ?? null,
    })),
    official_links: cz.officialLinks,
  }));

  const globalInstitutions = GLOBAL_INSTITUTIONS.map((inst) => ({
    id: inst.id,
    name: inst.name,
    short_name: inst.shortName,
    headquarters: inst.headquarters,
    mandate: inst.mandate,
    borderless_integration: inst.borderlessIntegration,
    official_links: inst.officialLinks,
  }));

  const payload = InstitutionsDashboardResponseSchema.parse({
    powers,
    blocs,
    currency_zones: currencyZones,
    global_institutions: globalInstitutions,
    fx_source: fxSource,
    provenance: {
      source: 'World Bank + IMF DataMapper + Official Central Banks & Portals',
      observation_date: fxDate,
      freshness_status: 'LIVE',
    },
  });

  if (process.env.NODE_ENV !== 'test' && powers.length >= 6) {
    cachedDashboard = {
      payload,
      expiresAt: Date.now() + 10 * 60 * 1000,
    };
  }

  return NextResponse.json(payload, { status: 200 });
}
