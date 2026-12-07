import { getOfficialCountryRecord } from '@/lib/data/officialSources';
import type { CountryGovernanceResponse } from '@/lib/schemas';

const WIKIDATA_SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const USER_AGENT =
  'BorderLess/1.0 (https://github.com/wani-amaan/BorderLess; currency & atlas project)';

interface SparqlBinding {
  headStateLabel?: { value?: string };
  headGovLabel?: { value?: string };
  centralBankLabel?: { value?: string };
  governmentUrl?: { value?: string };
  headStateOfficeUrl?: { value?: string };
  headGovOfficeUrl?: { value?: string };
  centralBankUrl?: { value?: string };
}

function cleanWikidataLabel(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || /^Q\d+$/.test(trimmed)) return null;
  return trimmed;
}

function sanitizeHttpUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchWikipediaSummaryPage(title: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(4500),
        cache: 'no-store',
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      content_urls?: { desktop?: { page?: string } };
    };
    return sanitizeHttpUrl(json.content_urls?.desktop?.page) ?? null;
  } catch {
    return null;
  }
}

export async function fetchCountryGovernance(
  iso3Input: string
): Promise<CountryGovernanceResponse> {
  const iso3 = iso3Input.toUpperCase();
  const officialRecord = getOfficialCountryRecord(iso3);

  const query = `
SELECT ?headStateLabel ?headGovLabel ?centralBankLabel ?governmentUrl ?headStateOfficeUrl ?headGovOfficeUrl ?centralBankUrl WHERE {
  ?country wdt:P298 "${iso3}".
  OPTIONAL { ?country wdt:P35 ?headState. }
  OPTIONAL { ?country wdt:P6 ?headGov. }
  OPTIONAL {
    ?country wdt:P1304 ?centralBank.
    OPTIONAL { ?centralBank wdt:P856 ?centralBankUrl. }
  }
  OPTIONAL { ?country wdt:P856 ?governmentUrl. }
  OPTIONAL {
    ?country wdt:P1906 ?headStateOffice.
    ?headStateOffice wdt:P856 ?headStateOfficeUrl.
  }
  OPTIONAL {
    ?country wdt:P1313 ?headGovOffice.
    ?headGovOffice wdt:P856 ?headGovOfficeUrl.
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 8
`.trim();

  try {
    const url = `${WIKIDATA_SPARQL_ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/sparql-results+json',
        'User-Agent': USER_AGENT,
      },
      signal: AbortSignal.timeout(8500),
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Wikidata returned HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      results?: { bindings?: SparqlBinding[] };
    };
    const bindings = json.results?.bindings ?? [];

    let headOfState: string | null = null;
    let headOfGovernment: string | null = null;
    let centralBank: string | null = null;
    let governmentUrl: string | null = null;
    let headStateOfficeUrl: string | null = null;
    let headGovOfficeUrl: string | null = null;
    let centralBankUrl: string | null = null;

    for (const row of bindings) {
      headOfState ??= cleanWikidataLabel(row.headStateLabel?.value);
      headOfGovernment ??= cleanWikidataLabel(row.headGovLabel?.value);
      centralBank ??= cleanWikidataLabel(row.centralBankLabel?.value);
      governmentUrl ??= sanitizeHttpUrl(row.governmentUrl?.value);
      headStateOfficeUrl ??= sanitizeHttpUrl(row.headStateOfficeUrl?.value);
      headGovOfficeUrl ??= sanitizeHttpUrl(row.headGovOfficeUrl?.value);
      centralBankUrl ??= sanitizeHttpUrl(row.centralBankUrl?.value);
    }

    const enrichedCentralBank = centralBank ?? officialRecord?.centralBankName ?? null;
    const enrichedGovUrl = governmentUrl ?? officialRecord?.governmentUrl ?? null;
    const enrichedStateUrl = headStateOfficeUrl ?? officialRecord?.headOfStateOfficeUrl ?? null;
    const enrichedGovOfficeUrl =
      headGovOfficeUrl ?? officialRecord?.headOfGovOfficeUrl ?? null;
    const enrichedBankUrl = centralBankUrl ?? officialRecord?.centralBankUrl ?? null;

    const resolvedState = headOfState ?? 'Not listed in Wikidata';
    let resolvedGov = headOfGovernment ?? 'Not listed in Wikidata';
    if (
      headOfState &&
      headOfGovernment &&
      headOfState.toLowerCase() === headOfGovernment.toLowerCase()
    ) {
      resolvedGov = 'Same as Head of State';
    }

    let wikiUrl: string | null = null;
    if (!enrichedGovUrl && officialRecord?.wikipediaTitle) {
      wikiUrl = await fetchWikipediaSummaryPage(officialRecord.wikipediaTitle);
    }

    const usedOfficialRegistry = Boolean(
      officialRecord &&
        (!centralBank ||
          !governmentUrl ||
          !centralBankUrl ||
          !headStateOfficeUrl ||
          !headGovOfficeUrl)
    );

    const hasAnyData = Boolean(
      headOfState || headOfGovernment || enrichedCentralBank || enrichedGovUrl || enrichedBankUrl
    );

    return {
      iso3,
      head_of_state: resolvedState,
      head_of_government: resolvedGov,
      central_bank: enrichedCentralBank ?? 'Not listed in Wikidata',
      government_url: enrichedGovUrl ?? wikiUrl,
      head_of_state_office_url: enrichedStateUrl,
      head_of_government_office_url: enrichedGovOfficeUrl,
      central_bank_url: enrichedBankUrl,
      provenance: {
        source: usedOfficialRegistry
          ? 'Wikidata SPARQL + Official Institutional Directory'
          : 'Wikidata SPARQL',
        observation_date: hasAnyData ? new Date().toISOString().slice(0, 10) : null,
        freshness_status: hasAnyData ? 'LIVE' : 'UNAVAILABLE',
      },
    };
  } catch {
    const wikiUrl = officialRecord?.wikipediaTitle
      ? await fetchWikipediaSummaryPage(officialRecord.wikipediaTitle)
      : null;

    if (officialRecord) {
      return {
        iso3,
        head_of_state: 'Not listed in Wikidata',
        head_of_government: 'Not listed in Wikidata',
        central_bank: officialRecord.centralBankName,
        government_url: officialRecord.governmentUrl ?? wikiUrl,
        head_of_state_office_url: officialRecord.headOfStateOfficeUrl ?? null,
        head_of_government_office_url: officialRecord.headOfGovOfficeUrl ?? null,
        central_bank_url: officialRecord.centralBankUrl,
        provenance: {
          source: 'Official Institutional Directory',
          observation_date: new Date().toISOString().slice(0, 10),
          freshness_status: 'LIVE',
        },
      };
    }

    return {
      iso3,
      head_of_state: 'Not listed in Wikidata',
      head_of_government: 'Not listed in Wikidata',
      central_bank: 'Not listed in Wikidata',
      government_url: wikiUrl,
      head_of_state_office_url: null,
      head_of_government_office_url: null,
      central_bank_url: null,
      provenance: {
        source: 'Wikidata SPARQL',
        observation_date: null,
        freshness_status: 'UNAVAILABLE',
      },
    };
  }
}
