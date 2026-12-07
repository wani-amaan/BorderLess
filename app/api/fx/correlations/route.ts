import { NextRequest, NextResponse } from 'next/server';
import { fetchCorrelations } from '@/lib/adapters/frankfurter';
import { getSupabaseAdmin } from '@/lib/db/supabase';
import {
  CorrelationDaysSchema,
  type CorrelationMatrixCell,
  type CorrelationPair,
  CorrelationsResponseSchema,
  CurrencyCodeSchema,
} from '@/lib/schemas';

export const dynamic = 'force-dynamic';

const CORR_TTL_MS = 24 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  const rawBase = req.nextUrl.searchParams.get('base') ?? 'USD';
  const rawDays = Number(req.nextUrl.searchParams.get('days') ?? '90');

  const parsedBase = CurrencyCodeSchema.safeParse(rawBase);
  const parsedDays = CorrelationDaysSchema.safeParse(rawDays);

  if (!parsedBase.success || !parsedDays.success) {
    return NextResponse.json(
      { error: 'Invalid correlation query parameters (base or days)' },
      { status: 400 }
    );
  }

  const base = parsedBase.data;
  const days = parsedDays.data;
  const pairKey = `CORR_${base}_${days}`;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data: cached } = await supabase
        .from('cached_fx_history')
        .select('supported, series, source, observation_date, expires_at')
        .eq('pair_key', pairKey)
        .maybeSingle();

      if (cached && cached.expires_at && new Date(cached.expires_at).getTime() > Date.now()) {
        const stored = cached.series as {
          min_overlap_days?: number;
          pairs?: CorrelationPair[];
          matrix?: CorrelationMatrixCell[];
          note?: string;
        };
        if (stored?.pairs && stored?.matrix) {
          const responsePayload = CorrelationsResponseSchema.parse({
            base,
            days,
            min_overlap_days: stored.min_overlap_days ?? 15,
            supported: Boolean(cached.supported),
            unavailable_reason: null,
            pairs: stored.pairs,
            matrix: stored.matrix,
            note:
              stored.note ??
              'Shows historical daily-return co-movement — correlation does not imply causation.',
            provenance: {
              source: cached.source,
              observation_date: cached.observation_date || null,
              freshness_status: 'CACHED',
            },
          });
          return NextResponse.json(responsePayload, { status: 200 });
        }
      }
    } catch {
      // Fall through to live calculation
    }
  }

  try {
    const live = await fetchCorrelations(base, days);
    const validated = CorrelationsResponseSchema.parse(live);

    if (supabase && validated.supported) {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + CORR_TTL_MS);
      await supabase.from('cached_fx_history').upsert(
        {
          pair_key: pairKey,
          base_currency: base,
          quote_currency: 'CORR',
          days,
          supported: true,
          series: {
            min_overlap_days: validated.min_overlap_days,
            pairs: validated.pairs,
            matrix: validated.matrix,
            note: validated.note,
          },
          source: validated.provenance.source,
          observation_date: validated.provenance.observation_date ?? now.toISOString().slice(0, 10),
          fetched_at: now.toISOString(),
          expires_at: expiresAt.toISOString(),
        },
        { onConflict: 'pair_key' }
      );
    }

    return NextResponse.json(validated, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error: 'Unable to compute FX correlations right now',
        details: err instanceof Error ? err.message : 'Upstream error',
      },
      { status: 502 }
    );
  }
}
