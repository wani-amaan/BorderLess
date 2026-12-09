'use client';

import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface CurrencySelectProps {
  label: string;
  value: string;
  currencies: Record<string, string>;
  onChange: (code: string) => void;
  testId?: string;
}

export function CurrencySelect({
  label,
  value,
  currencies,
  onChange,
  testId,
}: CurrencySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const options = useMemo(() => {
    const entries = Object.entries(currencies);
    if (entries.length === 0) {
      return [[value, value]] as Array<[string, string]>;
    }
    const q = query.trim().toLowerCase();
    return entries
      .filter(
        ([code, name]) =>
          !q ||
          code.toLowerCase().includes(q) ||
          name.toLowerCase().includes(q)
      )
      .sort(([a], [b]) => a.localeCompare(b));
  }, [currencies, query, value]);

  const currentName = currencies[value] ?? value;

  return (
    <div ref={wrapperRef} className="relative min-w-0">
      <span className="mb-1.5 block text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </span>
      <button
        type="button"
        data-testid={testId}
        onClick={() => {
          setQuery('');
          setOpen((prev) => !prev);
        }}
        className="flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-input bg-[#f8f6f1] px-3 text-left transition-colors hover:border-primary/45 hover:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none sm:h-10"
      >
        <div className="min-w-0 truncate">
          <span className="font-mono text-sm font-semibold text-foreground">
            {value}
          </span>
          <span className="ml-2 text-xs text-muted-foreground">
            {currentName}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ${
            open ? 'rotate-180 text-primary' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 left-0 z-40 mt-1.5 max-w-full overflow-hidden rounded-xl border border-border bg-white shadow-xl">
          <div className="flex items-center gap-2 border-b border-border bg-[#faf9f6] px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              type="text"
              autoFocus
              maxLength={64}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code or currency..."
              aria-label={`Search ${label} currency`}
              className="min-h-[32px] min-w-0 w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear currency search"
                onClick={() => setQuery('')}
                className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <ul
            className="max-h-[min(14rem,42dvh)] overflow-y-auto overscroll-contain p-1"
            role="listbox"
          >
            {options.length === 0 ? (
              <li className="px-3 py-3 text-center text-xs text-muted-foreground">
                No matching currencies
              </li>
            ) : (
              options.map(([code, name]) => {
                const selected = code === value;
                return (
                  <li key={code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChange(code);
                        setOpen(false);
                      }}
                      className={`flex min-h-[40px] w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors sm:min-h-0 ${
                        selected
                          ? 'bg-accent font-medium text-primary'
                          : 'text-foreground hover:bg-[#f6f4ee]'
                      }`}
                    >
                      <span className="flex shrink-0 items-center gap-1.5 font-mono font-semibold">
                        {selected && <Check className="h-3 w-3 text-primary" />}
                        {code}
                      </span>
                      <span className="ml-2 truncate text-muted-foreground">
                        {name}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
