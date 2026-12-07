import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockGenerateContent } = vi.hoisted(() => ({
  mockGenerateContent: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({
  getSupabaseAdmin: () => null,
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = {
      generateContent: mockGenerateContent,
    };
  },
}));

import { POST } from '@/app/api/ai/route';

function makeAiRequest(body: unknown, ip = '198.51.100.1') {
  return new Request('http://localhost:3000/api/ai', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  });
}

describe('/api/ai', () => {
  const prevEnv = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    IP_HASH_SALT: process.env.IP_HASH_SALT,
  };

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    process.env.GROQ_API_KEY = 'test-groq-key';
    process.env.OPENROUTER_API_KEY = 'test-openrouter-key';
    process.env.IP_HASH_SALT = 'test-salt-value';
    mockGenerateContent.mockReset();
  });

  afterEach(() => {
    process.env.GEMINI_API_KEY = prevEnv.GEMINI_API_KEY;
    process.env.GROQ_API_KEY = prevEnv.GROQ_API_KEY;
    process.env.OPENROUTER_API_KEY = prevEnv.OPENROUTER_API_KEY;
    process.env.IP_HASH_SALT = prevEnv.IP_HASH_SALT;
    vi.unstubAllGlobals();
  });

  it('rejects empty or overlong prompts with 400', async () => {
    const emptyRes = await POST(makeAiRequest({ prompt: '   ' }, '198.51.100.2'));
    expect(emptyRes.status).toBe(400);

    const longRes = await POST(
      makeAiRequest({ prompt: 'a'.repeat(401) }, '198.51.100.2')
    );
    expect(longRes.status).toBe(400);
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it('falls back cleanly from Gemini -> Groq -> OpenRouter', async () => {
    // Primary Gemini succeeds
    mockGenerateContent.mockResolvedValueOnce({ text: 'Gemini macro summary.' });
    const res1 = await POST(
      makeAiRequest(
        { prompt: 'Why did USD/INR move?', active_context: { from_currency: 'USD', to_currency: 'INR' } },
        '198.51.100.10'
      )
    );
    expect(res1.status).toBe(200);
    const json1 = await res1.json();
    expect(json1.provider_used).toBe('gemini');
    expect(json1.remaining_requests).toBe(9);

    // Gemini fails -> Groq succeeds
    mockGenerateContent.mockRejectedValueOnce(new Error('Gemini quota exceeded'));
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: 'Groq fallback summary.' } }],
          }),
          { status: 200 }
        )
      )
    );

    const res2 = await POST(
      makeAiRequest({ prompt: 'Explain purchasing power parity.' }, '198.51.100.10')
    );
    expect(res2.status).toBe(200);
    const json2 = await res2.json();
    expect(json2.provider_used).toBe('groq');
    expect(json2.remaining_requests).toBe(8);

    // Gemini & Groq fail -> OpenRouter succeeds
    mockGenerateContent.mockRejectedValueOnce(new Error('Gemini down'));
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response('Groq rate limited', { status: 429 }))
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              choices: [{ message: { content: 'OpenRouter free fallback summary.' } }],
            }),
            { status: 200 }
          )
        )
    );

    const res3 = await POST(
      makeAiRequest({ prompt: 'What is an interest rate differential?' }, '198.51.100.10')
    );
    expect(res3.status).toBe(200);
    const json3 = await res3.json();
    expect(json3.provider_used).toBe('openrouter');
    expect(json3.remaining_requests).toBe(7);
  });

  it('enforces 10 requests per hour per hashed IP and returns 429 on 11th', async () => {
    mockGenerateContent.mockResolvedValue({ text: 'Educational response.' });

    for (let i = 0; i < 10; i += 1) {
      const res = await POST(
        makeAiRequest({ prompt: `Question ${i + 1}` }, '198.51.100.50')
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.remaining_requests).toBe(9 - i);
    }

    const blocked = await POST(
      makeAiRequest({ prompt: 'Question 11' }, '198.51.100.50')
    );
    expect(blocked.status).toBe(429);

    // Separate IP still has full quota
    const otherIp = await POST(
      makeAiRequest({ prompt: 'Fresh IP question' }, '198.51.100.51')
    );
    expect(otherIp.status).toBe(200);
    const otherBody = await otherIp.json();
    expect(otherBody.remaining_requests).toBe(9);
  });
});
