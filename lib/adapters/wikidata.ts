import fs from 'node:fs';
import path from 'node:path';
import { getOfficialCountryRecord } from '@/lib/data/officialSources';
import type { CountryGovernanceResponse } from '@/lib/schemas';

const WIKIDATA_SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
const WIKIDATA_API_ENDPOINT = 'https://www.wikidata.org/w/api.php';
const WIKIPEDIA_API_ENDPOINT = 'https://en.wikipedia.org/w/api.php';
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

interface CountryMetaLookup {
  name: string;
  currency_code: string | null;
}

interface GovernanceDraft {
  headOfState: string | null;
  headOfGov: string | null;
  centralBank: string | null;
  governmentUrl: string | null;
  headStateOfficeUrl: string | null;
  headGovOfficeUrl: string | null;
  centralBankUrl: string | null;
}

let cachedMetaIndex: Map<string, CountryMetaLookup> | null = null;

function getCountryMetaIndex(): Map<string, CountryMetaLookup> {
  if (cachedMetaIndex) return cachedMetaIndex;
  const map = new Map<string, CountryMetaLookup>();
  try {
    const filePath = path.join(process.cwd(), 'public', 'data', 'country-meta.json');
    const raw = fs.readFileSync(filePath, 'utf8');
    const list = JSON.parse(raw) as Array<{
      iso3?: string;
      name?: string;
      currency_code?: string | null;
    }>;
    for (const item of list) {
      if (item.iso3 && item.name) {
        map.set(item.iso3.toUpperCase(), {
          name: item.name,
          currency_code: item.currency_code ?? null,
        });
      }
    }
  } catch {
    // Ignore if unavailable
  }
  cachedMetaIndex = map;
  return map;
}

function cleanWikidataLabel(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || /^Q\d+$/.test(trimmed)) return null;
  return trimmed;
}

function sanitizeHttpUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  let candidate = raw.trim();
  if (!candidate) return null;
  if (!/^https?:\/\//i.test(candidate) && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function deriveCurrencyArticleTitle(currencyCode: string | null): string | null {
  if (!currencyCode) return null;
  try {
    const display = new Intl.DisplayNames(['en'], { type: 'currency' }).of(currencyCode);
    if (!display || display === currencyCode) return null;
    const parts = display.trim().split(/\s+/);
    if (parts.length <= 1) return parts[0];
    return `${parts[0]} ${parts.slice(1).join(' ').toLowerCase()}`;
  } catch {
    return null;
  }
}

function stripBalancedTemplates(input: string, namesPattern?: RegExp): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    if (input[i] === '{' && input[i + 1] === '{') {
      let depth = 2;
      let j = i + 2;
      while (j < input.length && depth > 0) {
        if (input[j] === '{' && input[j + 1] === '{') {
          depth += 2;
          j += 2;
        } else if (input[j] === '}' && input[j + 1] === '}') {
          depth -= 2;
          j += 2;
        } else {
          j++;
        }
      }
      const inner = input.slice(i + 2, Math.max(i + 2, j - 2));
      const tplName = inner.split('|')[0].trim();
      if (!namesPattern || namesPattern.test(tplName)) {
        if (/^(nowrap|lang|small)$/i.test(tplName)) {
          const parts = inner.split('|');
          out += parts[parts.length - 1] ?? '';
        } else if (/^nbsp$/i.test(tplName)) {
          out += ' ';
        }
      } else {
        out += input.slice(i, j);
      }
      i = j;
    } else {
      out += input[i];
      i++;
    }
  }
  return out;
}

function parseInfoboxFields(wikitext: string): Record<string, string> {
  const fields: Record<string, string> = {};
  const match = /\{\{\s*Infobox\b/i.exec(wikitext);
  if (!match) return fields;

  const start = match.index;
  let depth = 0;
  let i = start;
  let end = wikitext.length;

  while (i < wikitext.length) {
    if (wikitext[i] === '{' && wikitext[i + 1] === '{') {
      depth++;
      i += 2;
    } else if (wikitext[i] === '}' && wikitext[i + 1] === '}') {
      depth--;
      i += 2;
      if (depth <= 0) {
        end = i - 2;
        break;
      }
    } else {
      i++;
    }
  }

  const block = wikitext.slice(start, end);
  let curKey: string | null = null;
  let curStart = 0;
  depth = 0;

  for (let p = 0; p < block.length; p++) {
    if (block[p] === '<' && block.slice(p, p + 4) === '<!--') {
      const closeComment = block.indexOf('-->', p + 4);
      if (closeComment !== -1) {
        p = closeComment + 2;
        continue;
      }
    }
    if (block[p] === '{' && block[p + 1] === '{') {
      depth++;
      p++;
      continue;
    }
    if (block[p] === '}' && block[p + 1] === '}') {
      depth--;
      p++;
      continue;
    }
    if (depth === 1 && (p === 0 || block[p - 1] === '\n')) {
      let ws = p;
      while (ws < block.length && (block[ws] === ' ' || block[ws] === '\t')) ws++;
      if (block[ws] === '|') {
        const rest = block.slice(ws + 1);
        const paramMatch = /^\s*([a-zA-Z0-9_ ]+?)\s*=/.exec(rest);
        if (paramMatch) {
          if (curKey) {
            fields[curKey] = block.slice(curStart, p).trim();
          }
          curKey = paramMatch[1].trim().toLowerCase().replace(/\s+/g, '_');
          curStart = ws + 1 + paramMatch[0].length;
          p = curStart - 1;
        }
      }
    }
  }

  if (curKey) {
    fields[curKey] = block.slice(curStart).trim();
  }
  return fields;
}

function cleanWikiTextValue(raw: string | undefined): string | null {
  if (!raw) return null;
  let cleaned = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref\b[^/]*\/>/gi, '')
    .replace(/<br\s*\/?>/gi, ', ');

  cleaned = stripBalancedTemplates(cleaned);
  cleaned = cleaned
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/'''|''/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[,;\s]+|[,;\s]+$/g, '')
    .trim();

  if (
    !cleaned ||
    cleaned.length > 140 ||
    /^(vacant|none|n\/a|office vacant|post vacant|abolished|-|\u2014)$/i.test(cleaned)
  ) {
    return null;
  }
  return cleaned;
}

function extractIssuingAuthorityName(raw: string | undefined): string | null {
  if (!raw) return null;
  const noRefs = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref\b[^/]*\/>/gi, '');

  const pipedMatch = /\[\[([^\]|#]+)\|([^\]]+)\]\]/.exec(noRefs);
  if (pipedMatch) {
    const target = pipedMatch[1].trim();
    if (/\b(bank|monetary authority|reserve|treasury|board|mint)\b/i.test(target)) {
      return target;
    }
  }
  return cleanWikiTextValue(noRefs);
}

function extractWikiUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const noComments = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref\b[^/]*\/>/gi, '');

  const tplMatch = /\{\{\s*(?:URL|Official[_ ]website)\s*\|\s*(?:1=)?([^|}\s]+)/i.exec(
    noComments
  );
  if (tplMatch) {
    return sanitizeHttpUrl(tplMatch[1]);
  }
  const urlMatch = /https?:\/\/[^\s\]|<>"']+/.exec(noComments);
  if (urlMatch) {
    return sanitizeHttpUrl(urlMatch[0]);
  }
  return null;
}

function extractFirstWikilinkTarget(raw: string | undefined): string | null {
  if (!raw) return null;
  const match = /\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]/.exec(raw);
  return match ? match[1].trim() : null;
}

async function fetchWikipediaCountryData(title: string): Promise<{
  qid: string | null;
  wikipediaUrl: string | null;
  headOfState: string | null;
  headOfGov: string | null;
  centralBank: string | null;
  governmentUrl: string | null;
  currencyTitle: string | null;
}> {
  const empty = {
    qid: null,
    wikipediaUrl: null,
    headOfState: null,
    headOfGov: null,
    centralBank: null,
    governmentUrl: null,
    currencyTitle: null,
  };
  try {
    const url = `${WIKIPEDIA_API_ENDPOINT}?action=query&prop=revisions|pageprops|info&rvprop=content&rvslots=main&rvsection=0&ppprop=wikibase_item&inprop=url&redirects=1&format=json&titles=${encodeURIComponent(
      title
    )}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(4800),
      cache: 'no-store',
    });
    if (!res.ok) return empty;
    const json = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            missing?: string;
            fullurl?: string;
            pageprops?: { wikibase_item?: string };
            revisions?: Array<{ slots?: { main?: { '*'?: string } } }>;
          }
        >;
      };
    };

    const page = Object.values(json.query?.pages ?? {})[0];
    if (!page || 'missing' in page) return empty;

    const qid =
      page.pageprops?.wikibase_item && /^Q\d+$/.test(page.pageprops.wikibase_item)
        ? page.pageprops.wikibase_item
        : null;
    const wikipediaUrl = sanitizeHttpUrl(page.fullurl);
    const wikitext = page.revisions?.[0]?.slots?.main?.['*'] ?? '';
    const fields = parseInfoboxFields(wikitext);

    let headOfState: string | null = null;
    let headOfGov: string | null = null;
    const isDeputyOrLegislative =
      /\b(vice president|deputy|speaker|president of the senate|chairperson of the senate|chairman of the spa|chief justice)\b/i;
    const isHeadGovTitle =
      /\b(prime minister|premier|chancellor|head of government|taoiseach|president of the government|president of the council|chief minister)\b/i;
    const isHeadStateTitle =
      /\b(president|monarch|king|queen|emperor|sultan|emir|amir|supreme leader|captain regent|governor-general|grand duke|prince|pope|general secretary)\b/i;

    for (let idx = 1; idx <= 3; idx++) {
      const roleTitle = cleanWikiTextValue(fields[`leader_title${idx}`]) ?? '';
      const personName = cleanWikiTextValue(fields[`leader_name${idx}`]);
      if (!personName) continue;
      if (isDeputyOrLegislative.test(roleTitle)) continue;

      if (!headOfGov && isHeadGovTitle.test(roleTitle)) {
        headOfGov = personName;
      } else if (!headOfState && (isHeadStateTitle.test(roleTitle) || idx === 1)) {
        headOfState = personName;
      } else if (!headOfGov && idx === 2 && !isHeadStateTitle.test(roleTitle)) {
        headOfGov = personName;
      }
    }

    const centralBank = extractIssuingAuthorityName(fields.central_bank);
    const governmentUrl = extractWikiUrl(fields.website ?? fields.official_website);
    const currencyTitle = extractFirstWikilinkTarget(fields.currency);

    return {
      qid,
      wikipediaUrl,
      headOfState,
      headOfGov,
      centralBank,
      governmentUrl,
      currencyTitle,
    };
  } catch {
    return empty;
  }
}

async function fetchWikipediaCurrencyData(currencyTitle: string): Promise<{
  centralBank: string | null;
  centralBankUrl: string | null;
}> {
  try {
    const url = `${WIKIPEDIA_API_ENDPOINT}?action=query&prop=revisions&rvprop=content&rvslots=main&rvsection=0&redirects=1&format=json&titles=${encodeURIComponent(
      currencyTitle
    )}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(4500),
      cache: 'no-store',
    });
    if (!res.ok) return { centralBank: null, centralBankUrl: null };
    const json = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            missing?: string;
            revisions?: Array<{ slots?: { main?: { '*'?: string } } }>;
          }
        >;
      };
    };
    const page = Object.values(json.query?.pages ?? {})[0];
    if (!page || 'missing' in page) {
      return { centralBank: null, centralBankUrl: null };
    }
    const wikitext = page.revisions?.[0]?.slots?.main?.['*'] ?? '';
    const fields = parseInfoboxFields(wikitext);
    return {
      centralBank: extractIssuingAuthorityName(
        fields.issuing_authority ?? fields.central_bank
      ),
      centralBankUrl: extractWikiUrl(
        fields.issuing_authority_website ?? fields.website
      ),
    };
  } catch {
    return { centralBank: null, centralBankUrl: null };
  }
}

interface WikidataStatement {
  rank?: string;
  mainsnak?: { datavalue?: { value?: string | { id?: string } } };
  qualifiers?: Record<string, unknown>;
}

function pickWikidataClaimValue(
  claims: Record<string, WikidataStatement[]> | undefined,
  prop: string
): string | null {
  const list = claims?.[prop];
  if (!Array.isArray(list) || list.length === 0) return null;

  const active = list.filter((s) => s.rank !== 'deprecated');
  const sorted = [...active].sort((a, b) => {
    const rankScore = (r?: string) => (r === 'preferred' ? 2 : 1);
    const hasEndA = a.qualifiers && 'P582' in a.qualifiers ? 1 : 0;
    const hasEndB = b.qualifiers && 'P582' in b.qualifiers ? 1 : 0;
    if (rankScore(b.rank) !== rankScore(a.rank)) {
      return rankScore(b.rank) - rankScore(a.rank);
    }
    return hasEndA - hasEndB;
  });

  const val = sorted[0]?.mainsnak?.datavalue?.value;
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object' && typeof val.id === 'string') return val.id;
  return null;
}

async function fetchWikidataRestByQid(qid: string): Promise<Partial<GovernanceDraft>> {
  try {
    const res = await fetch(
      `${WIKIDATA_API_ENDPOINT}?action=wbgetentities&ids=${encodeURIComponent(
        qid
      )}&props=claims&format=json`,
      {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(4500),
        cache: 'no-store',
      }
    );
    if (!res.ok) return {};
    const json = (await res.json()) as {
      entities?: Record<string, { claims?: Record<string, WikidataStatement[]> }>;
    };
    const claims = json.entities?.[qid]?.claims;
    if (!claims) return {};

    const headStateQid = pickWikidataClaimValue(claims, 'P35');
    const headGovQid = pickWikidataClaimValue(claims, 'P6');
    const bankQid = pickWikidataClaimValue(claims, 'P1304');
    const stateOfficeQid = pickWikidataClaimValue(claims, 'P1906');
    const govOfficeQid = pickWikidataClaimValue(claims, 'P1313');
    const govUrl = sanitizeHttpUrl(pickWikidataClaimValue(claims, 'P856'));

    const relatedQids = Array.from(
      new Set(
        [headStateQid, headGovQid, bankQid, stateOfficeQid, govOfficeQid].filter(
          (id): id is string => Boolean(id && /^Q\d+$/.test(id))
        )
      )
    );

    const labels = new Map<string, string>();
    const urls = new Map<string, string>();

    if (relatedQids.length > 0) {
      const relRes = await fetch(
        `${WIKIDATA_API_ENDPOINT}?action=wbgetentities&ids=${relatedQids.join(
          '|'
        )}&props=labels|claims&languages=en&format=json`,
        {
          headers: { 'User-Agent': USER_AGENT },
          signal: AbortSignal.timeout(4500),
          cache: 'no-store',
        }
      );
      if (relRes.ok) {
        const relJson = (await relRes.json()) as {
          entities?: Record<
            string,
            {
              labels?: { en?: { value?: string } };
              claims?: Record<string, WikidataStatement[]>;
            }
          >;
        };
        for (const id of relatedQids) {
          const ent = relJson.entities?.[id];
          const lbl = cleanWikidataLabel(ent?.labels?.en?.value);
          if (lbl) labels.set(id, lbl);
          const u = sanitizeHttpUrl(pickWikidataClaimValue(ent?.claims, 'P856'));
          if (u) urls.set(id, u);
        }
      }
    }

    return {
      headOfState: headStateQid ? labels.get(headStateQid) ?? null : null,
      headOfGov: headGovQid ? labels.get(headGovQid) ?? null : null,
      centralBank: bankQid ? labels.get(bankQid) ?? null : null,
      governmentUrl: govUrl,
      centralBankUrl: bankQid ? urls.get(bankQid) ?? null : null,
      headStateOfficeUrl: stateOfficeQid ? urls.get(stateOfficeQid) ?? null : null,
      headGovOfficeUrl: govOfficeQid ? urls.get(govOfficeQid) ?? null : null,
    };
  } catch {
    return {};
  }
}

async function fetchDbpediaCountryData(title: string): Promise<Partial<GovernanceDraft>> {
  try {
    const resourceTitle = title.trim().replace(/\s+/g, '_');
    const res = await fetch(
      `https://dbpedia.org/data/${encodeURIComponent(resourceTitle)}.json`,
      {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(3500),
        cache: 'no-store',
      }
    );
    if (!res.ok) return {};
    const json = (await res.json()) as Record<
      string,
      Record<string, Array<{ type?: string; value?: string }>>
    >;

    const entry =
      json[`http://dbpedia.org/resource/${resourceTitle}`] ??
      Object.values(json)[0];
    if (!entry) return {};

    const readTextOrUri = (predicate: string): string | null => {
      const val = entry[predicate]?.[0]?.value;
      if (!val) return null;
      if (val.startsWith('http://dbpedia.org/resource/')) {
        return val
          .replace('http://dbpedia.org/resource/', '')
          .replace(/_/g, ' ')
          .trim();
      }
      return cleanWikidataLabel(val);
    };

    const leaders = (entry['http://dbpedia.org/ontology/leader'] ?? [])
      .map((item) => item.value)
      .filter((v): v is string => Boolean(v))
      .map((v) =>
        v
          .replace('http://dbpedia.org/resource/', '')
          .replace(/_/g, ' ')
          .trim()
      );

    return {
      headOfState:
        leaders[0] ?? readTextOrUri('http://dbpedia.org/property/leaderName1'),
      headOfGov:
        leaders[1] ?? readTextOrUri('http://dbpedia.org/property/leaderName2'),
      governmentUrl: sanitizeHttpUrl(
        entry['http://xmlns.com/foaf/0.1/homepage']?.[0]?.value
      ),
    };
  } catch {
    return {};
  }
}

export async function fetchCountryGovernance(
  iso3Input: string
): Promise<CountryGovernanceResponse> {
  const iso3 = iso3Input.toUpperCase();
  const officialRecord = getOfficialCountryRecord(iso3);
  const metaEntry = getCountryMetaIndex().get(iso3);
  const wikiCountryTitle = officialRecord?.wikipediaTitle ?? metaEntry?.name ?? iso3;

  const draft: GovernanceDraft = {
    headOfState: null,
    headOfGov: null,
    centralBank: null,
    governmentUrl: null,
    headStateOfficeUrl: null,
    headGovOfficeUrl: null,
    centralBankUrl: null,
  };

  const sourcesUsed = new Set<string>();
  let sparqlSucceeded = false;

  // Tier 1: Wikidata SPARQL
  const sparqlQuery = `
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
    const sparqlUrl = `${WIKIDATA_SPARQL_ENDPOINT}?format=json&query=${encodeURIComponent(
      sparqlQuery
    )}`;
    const res = await fetch(sparqlUrl, {
      headers: {
        Accept: 'application/sparql-results+json',
        'User-Agent': USER_AGENT,
      },
      signal: AbortSignal.timeout(5500),
      cache: 'no-store',
    });

    if (res.ok) {
      const json = (await res.json()) as {
        results?: { bindings?: SparqlBinding[] };
      };
      const bindings = json.results?.bindings ?? [];
      if (bindings.length > 0) {
        for (const row of bindings) {
          draft.headOfState ??= cleanWikidataLabel(row.headStateLabel?.value);
          draft.headOfGov ??= cleanWikidataLabel(row.headGovLabel?.value);
          draft.centralBank ??= cleanWikidataLabel(row.centralBankLabel?.value);
          draft.governmentUrl ??= sanitizeHttpUrl(row.governmentUrl?.value);
          draft.headStateOfficeUrl ??= sanitizeHttpUrl(row.headStateOfficeUrl?.value);
          draft.headGovOfficeUrl ??= sanitizeHttpUrl(row.headGovOfficeUrl?.value);
          draft.centralBankUrl ??= sanitizeHttpUrl(row.centralBankUrl?.value);
        }
        if (draft.headOfState || draft.headOfGov || draft.centralBank) {
          sparqlSucceeded = true;
          sourcesUsed.add('Wikidata SPARQL');
        }
      }
    }
  } catch {
    // Fall through cleanly to Tiers 2-4
  }

  let wikipediaPageUrl: string | null = null;

  // Tier 2 & 3: Wikipedia Country Infobox + Wikidata REST (wbgetentities) + Currency Authority Infobox
  if (
    !draft.headOfState ||
    !draft.headOfGov ||
    !draft.centralBank ||
    !draft.centralBankUrl ||
    !draft.governmentUrl
  ) {
    const wpCountry = await fetchWikipediaCountryData(wikiCountryTitle);
    wikipediaPageUrl = wpCountry.wikipediaUrl;

    const currencyTitle =
      wpCountry.currencyTitle ?? deriveCurrencyArticleTitle(metaEntry?.currency_code ?? null);

    const [wdRest, wpCurrency] = await Promise.all([
      wpCountry.qid &&
      (!draft.headOfState || !draft.headOfGov || !draft.centralBank || !draft.centralBankUrl)
        ? fetchWikidataRestByQid(wpCountry.qid)
        : Promise.resolve<Partial<GovernanceDraft>>({}),
      currencyTitle && (!draft.centralBank || !draft.centralBankUrl)
        ? fetchWikipediaCurrencyData(currencyTitle)
        : Promise.resolve({ centralBank: null, centralBankUrl: null }),
    ]);

    if (wdRest.headOfState || wdRest.headOfGov || wdRest.centralBank) {
      sourcesUsed.add('Wikidata REST');
    }
    draft.headOfState ??= wdRest.headOfState ?? null;
    draft.headOfGov ??= wdRest.headOfGov ?? null;
    draft.centralBank ??= wdRest.centralBank ?? null;
    draft.governmentUrl ??= wdRest.governmentUrl ?? null;
    draft.centralBankUrl ??= wdRest.centralBankUrl ?? null;
    draft.headStateOfficeUrl ??= wdRest.headStateOfficeUrl ?? null;
    draft.headGovOfficeUrl ??= wdRest.headGovOfficeUrl ?? null;

    const usedWpCountry =
      (!draft.headOfState && Boolean(wpCountry.headOfState)) ||
      (!draft.headOfGov && Boolean(wpCountry.headOfGov)) ||
      (!draft.centralBank && Boolean(wpCountry.centralBank)) ||
      (!draft.governmentUrl && Boolean(wpCountry.governmentUrl));
    const usedWpCurrency =
      (!draft.centralBank && Boolean(wpCurrency.centralBank)) ||
      (!draft.centralBankUrl && Boolean(wpCurrency.centralBankUrl));

    draft.headOfState ??= wpCountry.headOfState;
    draft.headOfGov ??= wpCountry.headOfGov;
    draft.centralBank ??= wpCountry.centralBank ?? wpCurrency.centralBank;
    draft.governmentUrl ??= wpCountry.governmentUrl;
    draft.centralBankUrl ??= wpCurrency.centralBankUrl;

    if (usedWpCountry || usedWpCurrency) {
      sourcesUsed.add('Wikipedia Infobox');
    }
  }

  // Tier 4: DBpedia RDF fallback if still missing primary leaders
  if (!draft.headOfState || !draft.headOfGov) {
    const dbp = await fetchDbpediaCountryData(wikiCountryTitle);
    const usedDbp =
      (!draft.headOfState && Boolean(dbp.headOfState)) ||
      (!draft.headOfGov && Boolean(dbp.headOfGov));
    draft.headOfState ??= dbp.headOfState ?? null;
    draft.headOfGov ??= dbp.headOfGov ?? null;
    draft.governmentUrl ??= dbp.governmentUrl ?? null;
    if (usedDbp) {
      sourcesUsed.add('DBpedia');
    }
  }

  // Enrich with Verified Official Institutional Directory where available
  const usedOfficialRegistry = Boolean(
    officialRecord &&
      (!draft.centralBank ||
        !draft.governmentUrl ||
        !draft.centralBankUrl ||
        !draft.headStateOfficeUrl ||
        !draft.headGovOfficeUrl)
  );
  if (usedOfficialRegistry) {
    sourcesUsed.add('Official Institutional Directory');
  }

  const finalCentralBank = draft.centralBank ?? officialRecord?.centralBankName ?? null;
  const finalGovUrl = draft.governmentUrl ?? officialRecord?.governmentUrl ?? wikipediaPageUrl;
  const finalStateOfficeUrl =
    draft.headStateOfficeUrl ?? officialRecord?.headOfStateOfficeUrl ?? null;
  const finalGovOfficeUrl =
    draft.headGovOfficeUrl ?? officialRecord?.headOfGovOfficeUrl ?? null;
  const finalBankUrl = draft.centralBankUrl ?? officialRecord?.centralBankUrl ?? null;

  const resolvedState = draft.headOfState ?? 'Not listed in Wikidata';
  let resolvedGov = draft.headOfGov ?? 'Not listed in Wikidata';
  if (
    draft.headOfState &&
    draft.headOfGov &&
    draft.headOfState.toLowerCase() === draft.headOfGov.toLowerCase()
  ) {
    resolvedGov = 'Same as Head of State';
  }

  const hasAnyData = Boolean(
    draft.headOfState ||
      draft.headOfGov ||
      finalCentralBank ||
      finalGovUrl ||
      finalBankUrl
  );

  let provenanceSource = 'Wikidata SPARQL';
  if (sourcesUsed.size > 0) {
    provenanceSource = Array.from(sourcesUsed).join(' + ');
  } else if (sparqlSucceeded) {
    provenanceSource = 'Wikidata SPARQL';
  }

  return {
    iso3,
    head_of_state: resolvedState,
    head_of_government: resolvedGov,
    central_bank: finalCentralBank ?? 'Not listed in Wikidata',
    government_url: finalGovUrl,
    head_of_state_office_url: finalStateOfficeUrl,
    head_of_government_office_url: finalGovOfficeUrl,
    central_bank_url: finalBankUrl,
    provenance: {
      source: provenanceSource,
      observation_date: hasAnyData ? new Date().toISOString().slice(0, 10) : null,
      freshness_status: hasAnyData ? 'LIVE' : 'UNAVAILABLE',
    },
  };
}
