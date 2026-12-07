'use client';

import { ChevronDown, Search } from 'lucide-react';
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
    <div ref={wrapperRef} className="relative">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
        {label}
      </span>
      <button
        type="button"
        data-testid={testId}
        onClick={() => {
          setQuery('');
          setOpen((prev) => !prev);
        }}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-input bg-secondary/60 px-3 py-2.5 text-left transition-colors hover:border-cyan-500/40 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
      >
        <div className="min-w-0">
          <span className="font-mono text-sm font-semibold text-foreground">
            {value}
          </span>
          <span className="ml-2 truncate text-xs text-muted-foreground">
            {currentName}
          </span>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute right-0 left-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-border bg-popover shadow-2xl">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code or currency..."
              aria-label={`Search ${label} currency`}
              className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>
          <ul className="max-h-56 overflow-y-auto p-1" role="listbox">
            {options.length === 0 ? (
              <li className="px-3 py-2 text-xs text-muted-foreground">
                No matching currencies
              </li>
            ) : (
              options.map(([code, name]) => (
                <li key={code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={code === value}
                    onClick={() => {
                      onChange(code);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                      code === value
                        ? 'bg-cyan-500/15 text-cyan-300'
                        : 'text-foreground hover:bg-secondary'
                    }`}
                  >
                    <span className="font-mono font-semibold">{code}</span>
                    <span className="ml-2 truncate text-muted-foreground">
                      {name}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
