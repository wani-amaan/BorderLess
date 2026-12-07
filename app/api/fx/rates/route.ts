import { NextRequest, NextResponse } from 'next/server';
import { fetchLiveSpotRates } from '@/lib/adapters/fxRates';
import { getSupabaseAdmin } from '@/lib/db/supabase';
import { CurrencyCodeSchema, FxRatesResponseSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

const RATES_TTL_MS = 12 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  const rawBase = req.nextUrl.searchParams.get('base') ?? 'USD';
  const parsedBase = CurrencyCodeSchema.safeParse(rawBase);

  if (!parsedBase.success) {
    return NextResponse.json(
      { error: 'Invalid base currency code', details: parsedBase.error.issues[0]?.message },
      { status: 400 }
    );
  }

  const base = parsedBase.data;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data: cached } = await supabase
        .from('cached_fx_rates')
        .select('rates, source, observation_date, expires_at')
        .eq('base_currency', base)
        .maybeSingle();

      if (cached && cached.expires_at && new Date(cached.expires_at).getTime() > Date.now()) {
        const stored = cached.rates as {
          rates?: Record<string, string>;
          currencies?: Record<string, string>;
        };
        if (stored?.rates && stored?.currencies) {
          const responsePayload = FxRatesResponseSchema.parse({
            base,
            rates: stored.rates,
            currencies: stored.currencies,
            provenance: {
              source: cached.source,
              observation_date: cached.observation_date,
              freshness_status: 'CACHED',
            },
          });
          return NextResponse.json(responsePayload, { status: 200 });
        }
      }
    } catch {
      // Cache read failure falls through to live upstream fetch
    }
  }

  try {
    const live = await fetchLiveSpotRates(base);
    const validated = FxRatesResponseSchema.parse(live);

    if (supabase) {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + RATES_TTL_MS);
      await supabase.from('cached_fx_rates').upsert(
        {
          base_currency: base,
          rates: { rates: validated.rates, currencies: validated.currencies },
          source: validated.provenance.source,
          observation_date: validated.provenance.observation_date ?? now.toISOString().slice(0, 10),
          fetched_at: now.toISOString(),
          expires_at: expiresAt.toISOString(),
        },
        { onConflict: 'base_currency' }
      );
    }

    return NextResponse.json(validated, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error: 'Unable to fetch spot FX rates right now',
        details: err instanceof Error ? err.message : 'Upstream error',
      },
      { status: 502 }
    );
  }
}
