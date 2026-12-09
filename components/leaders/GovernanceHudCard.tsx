'use client';

import {
  ArrowRightLeft,
  Building2,
  Crown,
  ExternalLink,
  Landmark,
  X,
} from 'lucide-react';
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

interface OfficialLinkItem {
  label: string;
  href: string;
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

  const officialLinks: OfficialLinkItem[] = [];
  const seenHrefs = new Set<string>();
  const addLink = (label: string, href?: string | null) => {
    if (!href) return;
    const normalized = href.replace(/\/+$/, '').toLowerCase();
    if (seenHrefs.has(normalized)) return;
    seenHrefs.add(normalized);
    officialLinks.push({ label, href });
  };

  addLink('Head of State Office', gov?.head_of_state_office_url);
  addLink('Head of Gov. Office', gov?.head_of_government_office_url);
  addLink('Government Portal', gov?.government_url);
  addLink('Central Bank Website', gov?.central_bank_url);

  return (
    <div
      data-testid="governance-hud-card"
      className="pointer-events-auto flex max-h-[80dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-white/98 shadow-xl backdrop-blur-md md:max-h-[430px] md:max-w-sm lg:max-h-[470px]"
    >
      {/* Pinned header — Close button always visible across all viewports */}
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {flagSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={flagSrc}
              alt={`${country.name} flag`}
              className="mt-0.5 h-8 w-12 shrink-0 rounded border border-border object-cover shadow-2xs"
            />
          )}
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg leading-tight font-medium text-foreground break-words">
              {profile?.name ?? country.name}
            </h3>
            <p className="mt-0.5 text-xs leading-snug text-muted-foreground break-words">
              {profile?.official_name ?? country.iso3}
              {profile?.capital && profile.capital !== 'N/A'
                ? ` \u2022 ${profile.capital}`
                : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close governance card"
          onClick={onClose}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-[#f8f6f1] text-foreground transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="h-12 animate-pulse rounded-lg bg-[#f6f4ee]" />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-lg border border-amber-600/25 bg-amber-50 p-4 text-center text-xs text-amber-800">
            Unable to load governance details right now.
          </div>
        ) : (
          <div className="space-y-2 text-xs">
            <div className="flex items-start gap-2.5 rounded-lg border border-border/80 bg-[#f8f6f1] p-2.5">
              <Crown className="mt-0.5 h-4 w-4 shrink-0 text-[#b45309]" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-muted-foreground">Head of State</div>
                <div className="font-medium text-foreground break-words">
                  {gov?.head_of_state ?? 'Not listed in Wikidata'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-border/80 bg-[#f8f6f1] p-2.5">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-muted-foreground">
                  Head of Government
                </div>
                <div className="font-medium text-foreground break-words">
                  {gov?.head_of_government ?? 'Not listed in Wikidata'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-border/80 bg-[#f8f6f1] p-2.5">
              <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-muted-foreground">Central Bank</div>
                <div className="font-medium text-foreground break-words">
                  {gov?.central_bank ?? 'Not listed in Wikidata'}
                </div>
              </div>
            </div>

            {officialLinks.length > 0 && (
              <div
                data-testid="governance-official-links"
                className="rounded-lg border border-border/80 bg-[#f8f6f1] p-2.5"
              >
                <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                  Official Websites
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {officialLinks.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium text-primary transition-colors hover:border-primary/40 hover:bg-accent sm:min-h-0"
                    >
                      <span>{item.label}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-[#f6f4ee] px-3 py-2">
              <div className="min-w-0">
                <div className="text-[11px] text-muted-foreground">
                  Official Currency
                </div>
                <div className="font-mono text-xs font-semibold text-primary tabular-nums break-words">
                  {currencyCode ?? 'N/A'}
                  {rateVsUsd
                    ? ` \u2022 1 USD = ${Number(rateVsUsd).toFixed(4)} ${currencyCode}`
                    : ''}
                </div>
              </div>

              {currencyCode && (
                <Button
                  size="sm"
                  onClick={() => onConvertCurrency(currencyCode)}
                  className="h-9 gap-1 px-2.5 text-xs sm:h-7"
                >
                  <ArrowRightLeft className="h-3 w-3" />
                  Convert this currency
                </Button>
              )}
            </div>

            <div className="pt-1 font-mono text-[10px] text-muted-foreground break-words">
              Source: {gov?.provenance.source ?? 'Wikidata SPARQL'} / World Countries &bull;{' '}
              {gov?.provenance.observation_date ?? 'N/A'} &bull;{' '}
              {gov?.provenance.freshness_status ?? 'UNAVAILABLE'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
