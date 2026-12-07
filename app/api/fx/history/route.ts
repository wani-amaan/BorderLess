import { NextRequest, NextResponse } from 'next/server';
import { fetchFxHistory } from '@/lib/adapters/frankfurter';
import { getSupabaseAdmin } from '@/lib/db/supabase';
import { computeHistoryStats } from '@/lib/math/fx';
import {
  CurrencyCodeSchema,
  FxHistoryResponseSchema,
  type FxSeriesPoint,
  HistoryDaysSchema,
} from '@/lib/schemas';

export const dynamic = 'force-dynamic';

const HISTORY_TTL_MS = 24 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  const rawFrom = req.nextUrl.searchParams.get('from') ?? 'USD';
  const rawTo = req.nextUrl.searchParams.get('to') ?? 'INR';
  const rawDays = Number(req.nextUrl.searchParams.get('days') ?? '90');

  const parsedFrom = CurrencyCodeSchema.safeParse(rawFrom);
  const parsedTo = CurrencyCodeSchema.safeParse(rawTo);
  const parsedDays = HistoryDaysSchema.safeParse(rawDays);

  if (!parsedFrom.success || !parsedTo.success || !parsedDays.success) {
    return NextResponse.json(
      { error: 'Invalid history query parameters (from, to, or days)' },
      { status: 400 }
    );
  }

  const from = parsedFrom.data;
  const to = parsedTo.data;
  const days = parsedDays.data;
  const pairKey = `${from}_${to}_${days}`;
  const supabase = getSupabaseAdmin();

  if (supabase && from !== to) {
    try {
      const { data: cached } = await supabase
        .from('cached_fx_history')
        .select('supported, series, source, observation_date, expires_at')
        .eq('pair_key', pairKey)
        .maybeSingle();

      if (cached && cached.expires_at && new Date(cached.expires_at).getTime() > Date.now()) {
        const series = (cached.series as FxSeriesPoint[]) ?? [];
        const responsePayload = FxHistoryResponseSchema.parse({
          from,
          to,
          days,
          supported: Boolean(cached.supported),
          unavailable_reason: cached.supported
            ? null
            : 'Historical chart unavailable for this currency — spot rate only.',
          series,
          stats: cached.supported ? computeHistoryStats(series) : null,
          provenance: {
            source: cached.source,
            observation_date: cached.observation_date || null,
            freshness_status: cached.supported ? 'CACHED' : 'UNAVAILABLE',
          },
        });
        return NextResponse.json(responsePayload, { status: 200 });
      }
    } catch {
      // Fall through to live Frankfurter fetch
    }
  }

  try {
    const live = await fetchFxHistory(from, to, days);
    const validated = FxHistoryResponseSchema.parse(live);

    if (supabase && from !== to && validated.supported) {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + HISTORY_TTL_MS);
      await supabase.from('cached_fx_history').upsert(
        {
          pair_key: pairKey,
          base_currency: from,
          quote_currency: to,
          days,
          supported: validated.supported,
          series: validated.series,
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
        error: 'Unable to fetch historical FX series',
        details: err instanceof Error ? err.message : 'Upstream error',
      },
      { status: 502 }
    );
  }
}
