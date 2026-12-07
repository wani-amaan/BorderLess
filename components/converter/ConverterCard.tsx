'use client';

import { ArrowLeftRight, Info, Star } from 'lucide-react';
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

export function ConverterCard({
  from,
  to,
  onChangeFrom,
  onChangeTo,
  onSwap,
  onOpenCountryInfo,
}: ConverterCardProps) {
  const [amountInput, setAmountInput] = useState('100');
  const { data: ratesData, isLoading, isError } = useFxRates(from);
  const { data: countriesMeta = [] } = useCountryMetaList();
  const { recentPairs, favoritePairs, recordPair, toggleFavorite, isFavorite } =
    useSavedPairs();

  const currencies = ratesData?.currencies ?? {};
  const spotRate = from === to ? '1' : ratesData?.rates[to] ?? null;

  const converted = useMemo(() => {
    if (!spotRate) return null;
    const cleaned = amountInput.trim();
    if (!cleaned) return '0.0000';
    try {
      return convertAmount(cleaned, spotRate, 4);
    } catch {
      return null;
    }
  }, [amountInput, spotRate]);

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
      className="flex flex-col rounded-2xl border border-border bg-card/90 p-5 shadow-xl"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Currency Converter
          </h2>
          <p className="text-xs text-muted-foreground">
            {ratesData?.provenance
              ? `${ratesData.provenance.source} • ${
                  ratesData.provenance.observation_date ?? 'N/A'
                } • ${ratesData.provenance.freshness_status}`
              : 'Loading live rates...'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => toggleFavorite(from, to)}
          aria-label="Toggle favorite currency pair"
          className={`rounded-lg border p-2 transition-colors ${
            favActive
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-border bg-secondary/50 text-muted-foreground hover:text-foreground'
          }`}
        >
          <Star className={`h-4 w-4 ${favActive ? 'fill-amber-300' : ''}`} />
        </button>
      </div>

      {/* Amount */}
      <div className="mb-3">
        <label
          htmlFor="fx-amount-input"
          className="mb-1.5 block text-xs font-medium text-muted-foreground"
        >
          Amount ({from})
        </label>
        <input
          id="fx-amount-input"
          data-testid="fx-amount-input"
          type="number"
          min="0"
          step="any"
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          className="w-full rounded-xl border border-input bg-secondary/60 px-3.5 py-2.5 font-mono text-lg font-semibold text-foreground focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
        />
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
            onSwap();
            recordPair(to, from);
          }}
          aria-label="Swap currencies"
          className="flex h-10 w-full items-center justify-center rounded-xl border border-border bg-secondary/70 text-cyan-300 transition-colors hover:border-cyan-500/40 hover:bg-secondary sm:w-10"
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

      {/* Result Readout */}
      <div
        data-testid="fx-converted-output"
        className="mt-4 rounded-xl border border-cyan-500/20 bg-slate-950/70 p-4"
      >
        {isLoading ? (
          <div className="text-sm text-muted-foreground">Fetching spot rate...</div>
        ) : isError ? (
          <div className="text-sm text-rose-400">
            Unable to fetch live spot rates.
          </div>
        ) : converted !== null && spotRate !== null ? (
          <>
            <div className="text-xs text-muted-foreground">
              {amountInput || '0'} {from} =
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tracking-tight text-cyan-300 sm:text-3xl">
              {converted} <span className="text-lg text-emerald-300">{to}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-mono">
                1 {from} = {spotRate} {to}
              </span>
              {inverseRate && (
                <span className="font-mono">
                  1 {to} = {inverseRate} {from}
                </span>
              )}
            </div>
          </>
        ) : (
          <div className="text-sm text-amber-300">
            Enter a valid non-negative amount.
          </div>
        )}
      </div>

      {/* Country Info Quick Triggers */}
      <div className="mt-3 flex flex-wrap gap-2">
        {fromCountry && (
          <button
            type="button"
            onClick={() => onOpenCountryInfo(fromCountry.iso3)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/50 px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-500/40 hover:text-cyan-300"
          >
            <Info className="h-3.5 w-3.5 text-cyan-400" />
            Info: {fromCountry.name}
          </button>
        )}
        {toCountry && toCountry.iso3 !== fromCountry?.iso3 && (
          <button
            type="button"
            onClick={() => onOpenCountryInfo(toCountry.iso3)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/50 px-2.5 py-1.5 text-xs text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300"
          >
            <Info className="h-3.5 w-3.5 text-emerald-400" />
            Info: {toCountry.name}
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
            return (
              <button
                key={`${pair.from}-${pair.to}`}
                type="button"
                onClick={() => handleSelectPair(pair.from, pair.to)}
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                  pair.from === from && pair.to === to
                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                    : 'border-border bg-background/50 text-muted-foreground hover:text-foreground'
                }`}
              >
                {isFav ? '★ ' : ''}
                {pair.from}→{pair.to}
              </button>
            );
          })}
      </div>

      {/* Compact Historical Chart */}
      <HistoryChart from={from} to={to} />
    </section>
  );
}
