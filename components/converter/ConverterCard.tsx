'use client';

import Decimal from 'decimal.js';
import { ArrowLeftRight, Info, Star } from 'lucide-react';
import type React from 'react';
import { useMemo, useState } from 'react';
import { CurrencySelect } from '@/components/converter/CurrencySelect';
import { HistoryChart } from '@/components/converter/HistoryChart';
import { findPrimaryCountryForCurrency } from '@/lib/data/geoCurrency';
import { useCountryMetaList, useFxRates } from '@/lib/hooks/useBorderlessApi';
import { useSavedPairs } from '@/lib/hooks/useLocalPrefs';
import { computeInverseRate, convertAmount } from '@/lib/math/fx';

interface ConverterCardProps {
  from: string;
  to: string;
  onChangeFrom: (code: string) => void;
  onChangeTo: (code: string) => void;
  onSwap: () => void;
  onOpenCountryInfo: (iso3: string) => void;
}

const MAX_INPUT_CHARS = 24;
const MAX_SAFE_AMOUNT = new Decimal('1e18');

function clampNumericInput(raw: string): string {
  return raw.length > MAX_INPUT_CHARS ? raw.slice(0, MAX_INPUT_CHARS) : raw;
}

function preventExponentKeys(e: React.KeyboardEvent<HTMLInputElement>) {
  if (e.key === 'e' || e.key === 'E' || e.key === '+' || e.key === '-') {
    e.preventDefault();
  }
}

function isWithinAmountBounds(raw: string): boolean {
  if (!raw || /[eE+\-]/.test(raw)) return false;
  try {
    const d = new Decimal(raw);
    return d.isFinite() && !d.isNegative() && d.lte(MAX_SAFE_AMOUNT);
  } catch {
    return false;
  }
}

function convertReverseAmount(
  targetAmountStr: string,
  spotRateStr: string,
  decimals = 4
): string {
  const amount = new Decimal(targetAmountStr);
  const rate = new Decimal(spotRateStr);
  if (
    !amount.isFinite() ||
    amount.isNegative() ||
    !rate.isFinite() ||
    rate.lte(0)
  ) {
    throw new Error('Invalid reverse FX input');
  }
  return amount.div(rate).toFixed(decimals);
}

export function ConverterCard({
  from,
  to,
  onChangeFrom,
  onChangeTo,
  onSwap,
  onOpenCountryInfo,
}: ConverterCardProps) {
  const [activeField, setActiveField] = useState<'from' | 'to'>('from');
  const [fromRaw, setFromRaw] = useState('100');
  const [toRaw, setToRaw] = useState('');

  const { data: ratesData, isLoading, isError } = useFxRates(from);
  const { data: countriesMeta = [] } = useCountryMetaList();
  const { recentPairs, favoritePairs, recordPair, toggleFavorite, isFavorite } =
    useSavedPairs();

  const currencies = ratesData?.currencies ?? {};
  const spotRate = from === to ? '1' : ratesData?.rates[to] ?? null;

  const computedTo = useMemo(() => {
    if (activeField !== 'from' || !spotRate) return null;
    const cleaned = fromRaw.trim();
    if (!cleaned) return '0.0000';
    if (!isWithinAmountBounds(cleaned)) return null;
    try {
      return convertAmount(cleaned, spotRate, 4);
    } catch {
      return null;
    }
  }, [activeField, fromRaw, spotRate]);

  const computedFrom = useMemo(() => {
    if (activeField !== 'to' || !spotRate) return null;
    const cleaned = toRaw.trim();
    if (!cleaned) return '0.0000';
    if (!isWithinAmountBounds(cleaned)) return null;
    try {
      return convertReverseAmount(cleaned, spotRate, 4);
    } catch {
      return null;
    }
  }, [activeField, toRaw, spotRate]);

  const fromInputValue =
    activeField === 'from' ? fromRaw : computedFrom ?? '';
  const toInputValue =
    activeField === 'to' ? toRaw : computedTo ?? '';

  const hasInvalidInput =
    spotRate !== null &&
    ((activeField === 'from' && computedTo === null) ||
      (activeField === 'to' && computedFrom === null));

  const summaryFrom =
    activeField === 'from' ? fromRaw.trim() || '0' : computedFrom ?? '--';
  const summaryTo =
    activeField === 'to' ? toRaw.trim() || '0' : computedTo ?? '--';

  const inverseRate = useMemo(() => {
    if (!spotRate) return null;
    try {
      return computeInverseRate(spotRate, 6);
    } catch {
      return null;
    }
  }, [spotRate]);

  const fromCountry = useMemo(
    () => findPrimaryCountryForCurrency(from, countriesMeta),
    [from, countriesMeta]
  );
  const toCountry = useMemo(
    () => findPrimaryCountryForCurrency(to, countriesMeta),
    [to, countriesMeta]
  );

  const favActive = isFavorite(from, to);

  const handleSelectPair = (nextFrom: string, nextTo: string) => {
    onChangeFrom(nextFrom);
    onChangeTo(nextTo);
    recordPair(nextFrom, nextTo);
  };

  return (
    <section
      aria-label="Currency converter"
      className="surface-elevated flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-2 border-b border-border/80 pb-3.5">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-medium text-foreground">
            Currency Converter
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground break-words">
            {ratesData?.provenance
              ? `${ratesData.provenance.source} \u2022 ${
                  ratesData.provenance.observation_date ?? 'N/A'
                } \u2022 ${ratesData.provenance.freshness_status}`
              : 'Loading live rates...'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => toggleFavorite(from, to)}
          aria-label="Toggle favorite currency pair"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors sm:h-9 sm:w-9 ${
            favActive
              ? 'border-amber-500/40 bg-amber-50 text-[#B45309]'
              : 'border-border bg-[#f8f6f1] text-muted-foreground hover:bg-[#efece4] hover:text-foreground'
          }`}
        >
          <Star className={`h-4 w-4 ${favActive ? 'fill-[#B45309]' : ''}`} />
        </button>
      </div>

      {/* Source Amount (Editable) */}
      <div className="mb-3.5 min-w-0">
        <label
          htmlFor="fx-amount-input"
          className="mb-1.5 block text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
        >
          Amount ({from})
        </label>
        <div className="flex min-w-0 items-center gap-2 rounded-lg border border-input bg-[#f8f6f1] px-3.5 py-2.5 transition-colors focus-within:border-primary focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/20">
          <input
            id="fx-amount-input"
            data-testid="fx-amount-input"
            type="number"
            min="0"
            step="any"
            onKeyDown={preventExponentKeys}
            value={fromInputValue}
            onChange={(e) => {
              setActiveField('from');
              setFromRaw(clampNumericInput(e.target.value));
            }}
            placeholder="0.0000"
            className="w-full min-w-0 flex-1 bg-transparent font-mono text-lg font-semibold text-foreground tabular-nums [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="shrink-0 font-mono text-sm font-semibold text-primary">
            {from}
          </span>
        </div>
      </div>

      {/* From / Swap / To */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
        <CurrencySelect
          label="From"
          value={from}
          currencies={currencies}
          testId="currency-select-from"
          onChange={(code) => {
            onChangeFrom(code);
            recordPair(code, to);
          }}
        />

        <button
          type="button"
          data-testid="fx-swap-button"
          onClick={() => {
            if (activeField === 'to') {
              setFromRaw(toRaw);
              setActiveField('from');
            }
            onSwap();
            recordPair(to, from);
          }}
          aria-label="Swap currencies"
          className="flex h-11 w-full items-center justify-center rounded-lg border border-border bg-[#f8f6f1] text-primary transition-colors hover:border-primary/45 hover:bg-accent sm:h-10 sm:w-10"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>

        <CurrencySelect
          label="To"
          value={to}
          currencies={currencies}
          testId="currency-select-to"
          onChange={(code) => {
            onChangeTo(code);
            recordPair(from, code);
          }}
        />
      </div>

      {/* Target Amount (Two-way Editable) & Rate Readout */}
      <div
        data-testid="fx-converted-output"
        className="mt-4 min-w-0 overflow-hidden rounded-xl border border-primary/20 bg-[#f6f4ee] p-3.5 sm:p-4"
      >
        {isLoading ? (
          <div className="space-y-2 py-1">
            <div className="h-3 w-24 animate-pulse rounded bg-white" />
            <div className="h-8 w-44 animate-pulse rounded bg-white" />
          </div>
        ) : isError || spotRate === null ? (
          <div className="text-sm text-[#B91C1C]">
            Unable to fetch live spot rates.
          </div>
        ) : (
          <>
            <div className="mb-1.5 flex min-w-0 flex-col gap-0.5 text-xs font-medium text-muted-foreground sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
              <label
                htmlFor="fx-to-amount-input"
                className="shrink-0 text-[11px] tracking-wide uppercase"
              >
                Converted ({to})
              </label>
              <span className="min-w-0 max-w-full font-mono text-[11px] tabular-nums break-all">
                {summaryFrom} {from} = {summaryTo} {to}
              </span>
            </div>

            <div className="flex min-w-0 items-center gap-2 rounded-lg border border-input bg-white px-3 py-2 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
              <input
                id="fx-to-amount-input"
                data-testid="fx-to-amount-input"
                type="number"
                min="0"
                step="any"
                aria-label={`Converted amount in ${to}`}
                onKeyDown={preventExponentKeys}
                value={toInputValue}
                onChange={(e) => {
                  setActiveField('to');
                  setToRaw(clampNumericInput(e.target.value));
                }}
                placeholder="0.0000"
                className={`w-full min-w-0 flex-1 bg-transparent font-mono font-bold tracking-tight text-primary tabular-nums [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                  toInputValue.length > 16
                    ? 'text-base sm:text-xl'
                    : 'text-2xl sm:text-3xl'
                }`}
              />
              <span className="shrink-0 font-mono text-base font-semibold text-[#15803D] sm:text-lg">
                {to}
              </span>
            </div>

            {hasInvalidInput && (
              <div className="mt-1.5 text-xs font-medium text-[#B45309]">
                Enter a valid non-negative amount up to 1e18 (1,000,000,000,000,000,000).
              </div>
            )}

            <div className="mt-2.5 flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
              <span className="min-w-0 font-mono tabular-nums break-all">
                1 {from} = {spotRate} {to}
              </span>
              {inverseRate && (
                <span className="min-w-0 font-mono tabular-nums break-all">
                  1 {to} = {inverseRate} {from}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Country Info Quick Triggers */}
      <div className="mt-3 flex flex-wrap gap-2">
        {fromCountry && (
          <button
            type="button"
            onClick={() => onOpenCountryInfo(fromCountry.iso3)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border bg-[#f8f6f1] px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-white hover:text-primary sm:min-h-0"
          >
            <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>Info: {fromCountry.name}</span>
          </button>
        )}
        {toCountry && toCountry.iso3 !== fromCountry?.iso3 && (
          <button
            type="button"
            onClick={() => onOpenCountryInfo(toCountry.iso3)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border bg-[#f8f6f1] px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-[#15803D]/40 hover:bg-white hover:text-[#15803D] sm:min-h-0"
          >
            <Info className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
            <span>Info: {toCountry.name}</span>
          </button>
        )}
      </div>

      {/* Favorites & Recent Pairs */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-medium text-muted-foreground">
          {favoritePairs.length > 0 ? 'Saved / Recent:' : 'Recent:'}
        </span>
        {[...favoritePairs, ...recentPairs]
          .filter(
            (pair, idx, arr) =>
              arr.findIndex((p) => p.from === pair.from && p.to === pair.to) ===
              idx
          )
          .slice(0, 6)
          .map((pair) => {
            const isFav = isFavorite(pair.from, pair.to);
            const active = pair.from === from && pair.to === to;
            return (
              <button
                key={`${pair.from}-${pair.to}`}
                type="button"
                onClick={() => handleSelectPair(pair.from, pair.to)}
                className={`min-h-[32px] rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors sm:min-h-0 ${
                  active
                    ? 'border-primary/40 bg-accent font-medium text-primary'
                    : 'border-border bg-white text-muted-foreground hover:bg-[#f6f4ee] hover:text-foreground'
                }`}
              >
                {isFav ? '\u2605 ' : ''}
                {pair.from}
                {'\u2192'}
                {pair.to}
              </button>
            );
          })}
      </div>

      {/* Compact Historical Chart */}
      <HistoryChart from={from} to={to} />
    </section>
  );
}
