'use client';

import { ArrowRightLeft, Building2, Crown, Landmark, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CountryMetaItem } from '@/lib/data/geoCurrency';
import {
  useCountryGovernance,
  useCountryProfile,
  useFxRates,
} from '@/lib/hooks/useBorderlessApi';

interface GovernanceHudCardProps {
  country: CountryMetaItem;
  onClose: () => void;
  onConvertCurrency: (currencyCode: string) => void;
}

export function GovernanceHudCard({
  country,
  onClose,
  onConvertCurrency,
}: GovernanceHudCardProps) {
  const { data: profile } = useCountryProfile(country.iso3);
  const { data: gov, isLoading, isError } = useCountryGovernance(country.iso3);
  const { data: usdRates } = useFxRates('USD');

  const currencyCode = profile?.currency_code ?? country.currency_code;
  const rateVsUsd =
    currencyCode === 'USD'
      ? '1'
      : currencyCode && usdRates?.rates[currencyCode]
      ? usdRates.rates[currencyCode]
      : null;

  const flagSrc =
    profile?.flag_svg ||
    (country.cca2
      ? `https://flagcdn.com/${country.cca2.toLowerCase()}.svg`
      : '');

  return (
    <div
      data-testid="governance-hud-card"
      className="pointer-events-auto w-full max-w-sm rounded-2xl border border-cyan-500/30 bg-slate-950/88 p-4 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border/80 pb-3">
        <div className="flex items-center gap-3">
          {flagSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={flagSrc}
              alt={`${country.name} flag`}
              className="h-8 w-12 rounded border border-border object-cover"
            />
          )}
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-foreground">
              {profile?.name ?? country.name}
            </h3>
            <p className="truncate text-xs text-muted-foreground">
              {profile?.official_name ?? country.iso3}
              {profile?.capital && profile.capital !== 'N/A'
                ? ` • ${profile.capital}`
                : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close governance card"
          onClick={onClose}
          className="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isLoading ? (
        <div className="py-6 text-center text-xs text-muted-foreground">
          Querying Wikidata & country atlas...
        </div>
      ) : isError ? (
        <div className="py-5 text-center text-xs text-amber-300">
          Unable to load Wikidata governance details right now.
        </div>
      ) : (
        <div className="mt-3 space-y-2.5 text-xs">
          <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-secondary/40 p-2.5">
            <Crown className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div className="min-w-0">
              <div className="text-[11px] text-muted-foreground">Head of State</div>
              <div className="font-medium text-foreground">
                {gov?.head_of_state ?? 'Not listed in Wikidata'}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-secondary/40 p-2.5">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <div className="min-w-0">
              <div className="text-[11px] text-muted-foreground">
                Head of Government
              </div>
              <div className="font-medium text-foreground">
                {gov?.head_of_government ?? 'Not listed in Wikidata'}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-secondary/40 p-2.5">
            <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <div className="min-w-0">
              <div className="text-[11px] text-muted-foreground">Central Bank</div>
              <div className="font-medium text-foreground">
                {gov?.central_bank ?? 'Not listed in Wikidata'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-500/20 bg-slate-900/70 px-3 py-2">
            <div>
              <div className="text-[11px] text-muted-foreground">
                Official Currency
              </div>
              <div className="font-mono text-xs font-semibold text-cyan-300">
                {currencyCode ?? 'N/A'}
                {rateVsUsd
                  ? ` • 1 USD = ${Number(rateVsUsd).toFixed(4)} ${currencyCode}`
                  : ''}
              </div>
            </div>

            {currencyCode && (
              <Button
                size="sm"
                onClick={() => onConvertCurrency(currencyCode)}
                className="h-7 gap-1 px-2.5 text-xs"
              >
                <ArrowRightLeft className="h-3 w-3" />
                Convert this currency
              </Button>
            )}
          </div>

          <div className="pt-1 text-[11px] text-muted-foreground">
            Source: {gov?.provenance.source ?? 'Wikidata SPARQL'} / World Countries •{' '}
            {gov?.provenance.observation_date ?? 'N/A'} •{' '}
            {gov?.provenance.freshness_status ?? 'UNAVAILABLE'}
          </div>
        </div>
      )}
    </div>
  );
}
