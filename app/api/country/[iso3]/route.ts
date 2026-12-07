import { NextRequest, NextResponse } from 'next/server';
import { fetchCountryProfile } from '@/lib/adapters/countryMacro';
import { getSupabaseAdmin } from '@/lib/db/supabase';
import {
  type CountryProfileResponse,
  CountryProfileResponseSchema,
  Iso3Schema,
} from '@/lib/schemas';

export const dynamic = 'force-dynamic';

const COUNTRY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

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
        .select('profile_data, profile_expires_at')
        .eq('iso3', iso3)
        .maybeSingle();

      if (
        cached?.profile_data &&
        cached.profile_expires_at &&
        new Date(cached.profile_expires_at).getTime() > Date.now()
      ) {
        const stored = cached.profile_data as CountryProfileResponse;
        const responsePayload = CountryProfileResponseSchema.parse({
          ...stored,
          provenance: {
            ...stored.provenance,
            freshness_status: 'CACHED',
          },
        });
        return NextResponse.json(responsePayload, { status: 200 });
      }
    } catch {
      // Fall through to live fetch
    }
  }

  try {
    const live = await fetchCountryProfile(iso3);
    const validated = CountryProfileResponseSchema.parse(live);

    if (supabase) {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + COUNTRY_TTL_MS);
      await supabase.from('cached_countries').upsert(
        {
          iso3,
          profile_data: validated,
          profile_fetched_at: now.toISOString(),
          profile_expires_at: expiresAt.toISOString(),
        },
        { onConflict: 'iso3' }
      );
    }

    return NextResponse.json(validated, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upstream error';
    if (msg.startsWith('COUNTRY_NOT_FOUND:')) {
      return NextResponse.json({ error: `Country ${iso3} not found` }, { status: 404 });
    }
    return NextResponse.json(
      { error: 'Unable to fetch country profile', details: msg },
      { status: 502 }
    );
  }
}
