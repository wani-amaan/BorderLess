import { NextResponse } from 'next/server';
import { HealthResponseSchema } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

export async function GET() {
  const payload = HealthResponseSchema.parse({
    status: 'ok',
    service: 'borderless',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
    dependencies: {
      supabase_configured: Boolean(
        process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
      ),
      ai_providers_configured: [
        process.env.GEMINI_API_KEY ? 'gemini' : null,
        process.env.GROQ_API_KEY ? 'groq' : null,
        process.env.OPENROUTER_API_KEY ? 'openrouter' : null,
      ].filter((provider): provider is string => provider !== null),
    },
  });

  return NextResponse.json(payload, { status: 200 });
}
