import { NextRequest, NextResponse } from 'next/server';
import { fetchCountryGovernance } from '@/lib/adapters/wikidata';
import { getSupabaseAdmin } from '@/lib/db/supabase';
import {
  type CountryGovernanceResponse,
  CountryGovernanceResponseSchema,
  Iso3Schema,
} from '@/lib/schemas';

export const dynamic = 'force-dynamic';

const GOVERNANCE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ iso3: string }> }
) {
  const { iso3: rawIso3 } = await context.params;
  const parsedIso3 = Iso3Schema.safeParse(rawIso3);

  if (!parsedIso3.success) {
    return NextResponse.json(
      { error: 'Invalid ISO3 country code', details: parsedIso3.error.issues[0]?.message },
      { status: 400 }
    );
  }

  const iso3 = parsedIso3.data;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data: cached } = await supabase
        .from('cached_countries')
        .select('governance_data, governance_expires_at')
        .eq('iso3', iso3)
        .maybeSingle();

      if (
        cached?.governance_data &&
        cached.governance_expires_at &&
        new Date(cached.governance_expires_at).getTime() > Date.now() &&
        'central_bank_url' in (cached.governance_data as Record<string, unknown>)
      ) {
        const stored = cached.governance_data as CountryGovernanceResponse;
        const responsePayload = CountryGovernanceResponseSchema.parse({
          ...stored,
          provenance: {
            ...stored.provenance,
            freshness_status: 'CACHED',
          },
        });
        return NextResponse.json(responsePayload, { status: 200 });
      }
    } catch {
      // Fall through to live Wikidata fetch
    }
  }

  const live = await fetchCountryGovernance(iso3);
  const validated = CountryGovernanceResponseSchema.parse(live);

  if (supabase && validated.provenance.freshness_status !== 'UNAVAILABLE') {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + GOVERNANCE_TTL_MS);
    await supabase.from('cached_countries').upsert(
      {
        iso3,
        governance_data: validated,
        governance_fetched_at: now.toISOString(),
        governance_expires_at: expiresAt.toISOString(),
      },
      { onConflict: 'iso3' }
    );
  }

  return NextResponse.json(validated, { status: 200 });
}
