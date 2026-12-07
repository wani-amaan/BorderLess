'use client';

import { AlertTriangle, Send, Sparkles, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { AiActiveContext, AiResponse } from '@/lib/schemas';

interface AskAiDrawerProps {
  open: boolean;
  onClose: () => void;
  activeContext: AiActiveContext;
}

interface ChatEntry {
  id: string;
  prompt: string;
  response?: AiResponse;
  error?: string;
}

let entryCounter = 0;
function nextEntryId(): string {
  entryCounter += 1;
  return `entry-${entryCounter}`;
}

const STARTER_PROMPTS = [
  'What macro factors typically move this currency pair?',
  'How do central bank interest rates affect exchange rates?',
  'What is the difference between spot FX and purchasing power?',
];

export function AskAiDrawer({
  open,
  onClose,
  activeContext,
}: AskAiDrawerProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const entryId = nextEntryId();
    setLoading(true);
    setPrompt('');
    setEntries((prev) => [...prev, { id: entryId, prompt: trimmed }]);

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          active_context: activeContext,
        }),
      });

      const body = (await res.json()) as Partial<AiResponse> & {
        error?: string;
      };

      if (!res.ok) {
        setEntries((prev) =>
          prev.map((item) =>
            item.id === entryId
              ? {
                  ...item,
                  error:
                    body.error ??
                    'Unable to get an AI answer right now. Please try again.',
                }
              : item
          )
        );
        if (res.status === 429) {
          setRemaining(0);
        }
        return;
      }

      const fullResponse = body as AiResponse;
      setRemaining(fullResponse.remaining_requests);
      setEntries((prev) =>
        prev.map((item) =>
          item.id === entryId ? { ...item, response: fullResponse } : item
        )
      );
    } catch {
      setEntries((prev) =>
        prev.map((item) =>
          item.id === entryId
            ? {
                ...item,
                error: 'Network error contacting Ask AI. Please try again.',
              }
            : item
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(prompt);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        data-testid="ask-ai-drawer"
        role="dialog"
        aria-label="Ask AI macro explainer"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Ask AI</h2>
              <p className="text-[11px] text-muted-foreground">
                Educational macro & FX explainer
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close Ask AI drawer"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-secondary/40 px-5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
            <span>Context:</span>
            {activeContext?.from_currency && activeContext?.to_currency && (
              <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                {activeContext.from_currency} → {activeContext.to_currency}
              </span>
            )}
            {activeContext?.tab && (
              <span className="rounded-md border border-border bg-background/60 px-2 py-0.5 text-[11px] capitalize text-slate-300">
                {activeContext.tab}
              </span>
            )}
          </div>
          {remaining !== null && (
            <span
              data-testid="ask-ai-remaining"
              className="font-mono text-[11px] text-slate-300"
            >
              {remaining} left this hour
            </span>
          )}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {entries.length === 0 && (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Ask about currency mechanics, inflation, central banks, or
                correlation metrics. Questions are rate-limited to 10/hour and
                never provide financial advice.
              </p>
              <div className="space-y-2">
                <div className="text-[11px] font-medium text-slate-400">
                  Suggested questions
                </div>
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void submitQuestion(q)}
                    disabled={loading}
                    className="block w-full rounded-xl border border-border bg-secondary/40 px-3 py-2 text-left text-xs text-slate-200 transition-colors hover:border-cyan-500/40 hover:bg-secondary/80"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {entries.map((entry) => (
            <div key={entry.id} className="space-y-2">
              <div className="ml-6 rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3.5 py-2.5 text-xs text-cyan-50">
                {entry.prompt}
              </div>

              {entry.response ? (
                <div
                  data-testid="ask-ai-answer"
                  className="mr-4 space-y-2 rounded-xl border border-border bg-secondary/50 px-3.5 py-3 text-xs leading-relaxed text-slate-200"
                >
                  <p className="whitespace-pre-line">{entry.response.answer}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-[10px] text-muted-foreground">
                    <span className="font-mono uppercase text-cyan-300">
                      Provider: {entry.response.provider_used}
                    </span>
                    <span>{entry.response.provenance_note}</span>
                  </div>
                </div>
              ) : entry.error ? (
                <div
                  data-testid="ask-ai-error"
                  className="mr-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{entry.error}</span>
                </div>
              ) : (
                <div className="mr-4 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs text-muted-foreground">
                  Thinking...
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-border bg-background/60 p-4"
        >
          <div className="space-y-2">
            <textarea
              rows={2}
              maxLength={400}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask about FX drivers, central banks, or macro trends..."
              aria-label="Ask AI question"
              className="w-full resize-none rounded-xl border border-input bg-secondary/70 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-cyan-500 focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-muted-foreground">
                {prompt.trim().length}/400
              </span>
              <Button
                type="submit"
                size="sm"
                data-testid="ask-ai-submit"
                disabled={loading || prompt.trim().length === 0}
                className="h-8 gap-1.5 px-3 text-xs"
              >
                <Send className="h-3.5 w-3.5" />
                {loading ? 'Sending...' : 'Ask'}
              </Button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  );
}
