import type { CountryGovernanceResponse } from '@/lib/schemas';

const WIKIDATA_SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const USER_AGENT =
  'BorderLess/1.0 (https://github.com/wani-amaan/BorderLess; student currency & atlas project)';

interface SparqlBinding {
  headStateLabel?: { value?: string };
  headGovLabel?: { value?: string };
  centralBankLabel?: { value?: string };
}

function cleanWikidataLabel(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || /^Q\d+$/.test(trimmed)) return null;
  return trimmed;
}

export async function fetchCountryGovernance(
  iso3Input: string
): Promise<CountryGovernanceResponse> {
  const iso3 = iso3Input.toUpperCase();
  const query = `
SELECT ?headStateLabel ?headGovLabel ?centralBankLabel WHERE {
  ?country wdt:P298 "${iso3}".
  OPTIONAL { ?country wdt:P35 ?headState. }
  OPTIONAL { ?country wdt:P6 ?headGov. }
  OPTIONAL { ?country wdt:P1304 ?centralBank. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 5
`.trim();

  try {
    const url = `${WIKIDATA_SPARQL_ENDPOINT}?format=json&query=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/sparql-results+json',
        'User-Agent': USER_AGENT,
      },
      signal: AbortSignal.timeout(9000),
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

    for (const row of bindings) {
      headOfState ??= cleanWikidataLabel(row.headStateLabel?.value);
      headOfGovernment ??= cleanWikidataLabel(row.headGovLabel?.value);
      centralBank ??= cleanWikidataLabel(row.centralBankLabel?.value);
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
      provenance: {
        source: 'Wikidata SPARQL',
        observation_date: null,
        freshness_status: 'UNAVAILABLE',
      },
    };
  }
}
