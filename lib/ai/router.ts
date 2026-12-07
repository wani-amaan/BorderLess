import { GoogleGenAI } from '@google/genai';
import type { AiActiveContext, AiProvider } from '@/lib/schemas';

export class AiConfigError extends Error {}
export class AiUpstreamError extends Error {}

const SYSTEM_PROMPT = [
  'You are the BorderLess macro and foreign-exchange explainer.',
  'Answer clearly and concisely in 3 to 5 sentences or short bullet points.',
  'Rules:',
  '1. Never invent live exchange rates, GDP figures, inflation numbers, or political officeholders that are not provided in the active screen context.',
  '2. If a user asks for a live rate or country metric not in context, tell them which currency or country to select in BorderLess to view verified data.',
  '3. Never give personalized financial, trading, or investment advice.',
  '4. Keep explanations educational and grounded in macroeconomics.',
].join(' ');

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function formatUserPrompt(prompt: string, context?: AiActiveContext): string {
  if (!context) return prompt;

  const lines: string[] = [];
  if (context.tab) lines.push(`Active tab: ${context.tab}`);
  if (context.from_currency && context.to_currency) {
    lines.push(`Currency pair: ${context.from_currency} -> ${context.to_currency}`);
  }
  if (context.amount && context.converted_amount) {
    lines.push(`Current conversion: ${context.amount} -> ${context.converted_amount}`);
  }
  if (context.rate) {
    lines.push(`Displayed spot rate: ${context.rate}`);
  }
  if (context.selected_country) {
    lines.push(
      `Selected country: ${context.selected_country}${
        context.selected_iso3 ? ` (${context.selected_iso3})` : ''
      }`
    );
  }
  if (context.compare_countries && context.compare_countries.length > 0) {
    lines.push(`Compared countries: ${context.compare_countries.join(', ')}`);
  }

  if (lines.length === 0) return prompt;
  return `Active screen context:\n${lines.join('\n')}\n\nUser question:\n${prompt}`;
}

async function callGemini(
  apiKey: string,
  userPrompt: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });
  const response = await withTimeout(
    ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: userPrompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.3,
        maxOutputTokens: 450,
      },
    }),
    4800,
    'Gemini request timed out'
  );
  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty response');
  }
  return text;
}

async function callGroq(apiKey: string, userPrompt: string): Promise<string> {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 450,
    }),
    signal: AbortSignal.timeout(4500),
  });

  if (!res.ok) {
    throw new Error(`Groq returned HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error('Groq returned an empty response');
  }
  return text;
}

async function callOpenRouter(
  apiKey: string,
  userPrompt: string
): Promise<string> {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-Title': 'BorderLess',
    },
    body: JSON.stringify({
      model: 'openrouter/free',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 450,
    }),
    signal: AbortSignal.timeout(4500),
  });

  if (!res.ok) {
    throw new Error(`OpenRouter returned HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error('OpenRouter returned an empty response');
  }
  return text;
}

export async function askAiWithFallback(
  prompt: string,
  context?: AiActiveContext
): Promise<{ answer: string; provider_used: AiProvider }> {
  const providers: Array<{
    name: AiProvider;
    run: (text: string) => Promise<string>;
  }> = [];

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    providers.push({
      name: 'gemini',
      run: (text) => callGemini(geminiKey, text),
    });
  }

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    providers.push({
      name: 'groq',
      run: (text) => callGroq(groqKey, text),
    });
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    providers.push({
      name: 'openrouter',
      run: (text) => callOpenRouter(openRouterKey, text),
    });
  }

  if (providers.length === 0) {
    throw new AiConfigError('No AI providers are configured on the server.');
  }

  const formattedPrompt = formatUserPrompt(prompt, context);
  const errors: string[] = [];

  for (const provider of providers) {
    try {
      const answer = await provider.run(formattedPrompt);
      return { answer, provider_used: provider.name };
    } catch (err) {
      errors.push(
        `${provider.name}: ${err instanceof Error ? err.message : 'failed'}`
      );
    }
  }

  throw new AiUpstreamError(
    `All configured AI providers failed (${errors.join('; ')})`
  );
}
