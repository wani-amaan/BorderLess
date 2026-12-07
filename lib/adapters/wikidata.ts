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

export async function fetchCountryGovernance(
  iso3Input: string
): Promise<CountryGovernanceResponse> {
  const iso3 = iso3Input.toUpperCase();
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
      signal: AbortSignal.timeout(6500),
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

    const resolvedState = headOfState ?? 'Not listed in Wikidata';
    let resolvedGov = headOfGovernment ?? 'Not listed in Wikidata';
    if (
      headOfState &&
      headOfGovernment &&
      headOfState.toLowerCase() === headOfGovernment.toLowerCase()
    ) {
      resolvedGov = 'Same as Head of State';
    }

    return {
      iso3,
      head_of_state: resolvedState,
      head_of_government: resolvedGov,
      central_bank: centralBank ?? 'Not listed in Wikidata',
      government_url: governmentUrl,
      head_of_state_office_url: headStateOfficeUrl,
      head_of_government_office_url: headGovOfficeUrl,
      central_bank_url: centralBankUrl,
      provenance: {
        source: 'Wikidata SPARQL',
        observation_date: new Date().toISOString().slice(0, 10),
        freshness_status: 'LIVE',
      },
    };
  } catch {
    return {
      iso3,
      head_of_state: 'Not listed in Wikidata',
      head_of_government: 'Not listed in Wikidata',
      central_bank: 'Not listed in Wikidata',
      government_url: null,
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
