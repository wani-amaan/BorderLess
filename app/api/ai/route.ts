import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  AiConfigError,
  AiUpstreamError,
  askAiWithFallback,
} from '@/lib/ai/router';
import { getSupabaseAdmin } from '@/lib/db/supabase';
import { AiRequestSchema, AiResponseSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

const MAX_REQUESTS_PER_HOUR = 10;
const WINDOW_MS = 60 * 60 * 1000;

const memoryBuckets = new Map<string, { windowStartMs: number; count: number }>();

function extractClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp || 'unknown';
}

function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT?.trim() || 'borderless-fallback-salt';
  return crypto.createHash('sha256').update(`${ip}:${salt}`).digest('hex');
}

async function consumeRateLimit(
  ipHash: string
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      const { data: existing, error: selectErr } = await supabase
        .from('ai_rate_limits')
        .select('window_start, request_count')
        .eq('ip_hash', ipHash)
        .maybeSingle();

      if (!selectErr) {
        const windowStartMs = existing?.window_start
          ? Date.parse(existing.window_start)
          : 0;
        const windowExpired =
          !existing || Number.isNaN(windowStartMs) || now - windowStartMs >= WINDOW_MS;

        if (windowExpired) {
          const nowIso = new Date(now).toISOString();
          await supabase.from('ai_rate_limits').upsert(
            {
              ip_hash: ipHash,
              window_start: nowIso,
              request_count: 1,
              updated_at: nowIso,
            },
            { onConflict: 'ip_hash' }
          );
          return { allowed: true, remaining: MAX_REQUESTS_PER_HOUR - 1 };
        }

        const currentCount = existing.request_count ?? 0;
        if (currentCount >= MAX_REQUESTS_PER_HOUR) {
          return { allowed: false, remaining: 0 };
        }

        const nextCount = currentCount + 1;
        await supabase
          .from('ai_rate_limits')
          .update({
            request_count: nextCount,
            updated_at: new Date(now).toISOString(),
          })
          .eq('ip_hash', ipHash);

        return {
          allowed: true,
          remaining: Math.max(0, MAX_REQUESTS_PER_HOUR - nextCount),
        };
      }
    } catch {
      // Fall back to process memory if Supabase is temporarily unreachable
    }
  }

  const bucket = memoryBuckets.get(ipHash);
  if (!bucket || now - bucket.windowStartMs >= WINDOW_MS) {
    memoryBuckets.set(ipHash, { windowStartMs: now, count: 1 });
    return { allowed: true, remaining: MAX_REQUESTS_PER_HOUR - 1 };
  }

  if (bucket.count >= MAX_REQUESTS_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }

  bucket.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, MAX_REQUESTS_PER_HOUR - bucket.count),
  };
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = AiRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Invalid AI request.',
      },
      { status: 400 }
    );
  }

  const ipHash = hashIp(extractClientIp(request));
  const limit = await consumeRateLimit(ipHash);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          'Hourly limit reached (10 questions/hour). Please try again later.',
      },
      {
        status: 429,
        headers: { 'Retry-After': '3600' },
      }
    );
  }

  try {
    const result = await askAiWithFallback(
      parsed.data.prompt,
      parsed.data.active_context
    );

    const payload = AiResponseSchema.parse({
      answer: result.answer,
      provider_used: result.provider_used,
      remaining_requests: limit.remaining,
      provenance_note:
        'Educational macro commentary only — not financial advice. Live figures are grounded from your active BorderLess view.',
    });

    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    if (err instanceof AiConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    if (err instanceof AiUpstreamError) {
      return NextResponse.json(
        {
          error:
            'AI assistants are temporarily busy. Please try again in a moment.',
          details: err.message,
        },
        { status: 502 }
      );
    }
    return NextResponse.json(
      { error: 'Unexpected error generating AI response.' },
      { status: 500 }
    );
  }
}
