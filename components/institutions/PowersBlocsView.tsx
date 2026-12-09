'use client';

import {
  ArrowRightLeft,
  BarChart3,
  Building2,
  ExternalLink,
  Globe2,
  Landmark,
  MapPin,
  RefreshCw,
  Scale,
  Search,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { MAP_OVERLAY_ZONES } from '@/lib/data/officialSources';
import {
  useCountryMetaList,
  useInstitutionsDashboard,
} from '@/lib/hooks/useBorderlessApi';

interface PowersBlocsViewProps {
  onOpenCountryInfo: (iso3: string) => void;
  onConvertCurrency: (currencyCode: string) => void;
  onHighlightZoneOnMap: (zoneId: string) => void;
}

type FocusSection = 'all' | 'powers' | 'blocs' | 'global';

const CURRENCY_ZONES = MAP_OVERLAY_ZONES.filter(
  (z) => z.category === 'currency_zone'
);

function formatCompactUsd(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  return `$${val.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

function formatCompactCount(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  if (val >= 1e9) return `${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `${(val / 1e6).toFixed(1)}M`;
  return val.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function PowersBlocsView({
  onOpenCountryInfo,
  onConvertCurrency,
  onHighlightZoneOnMap,
}: PowersBlocsViewProps) {
  const { data, isLoading, isError, refetch, isFetching } =
    useInstitutionsDashboard();
  const { data: countriesMeta = [] } = useCountryMetaList();
  const [section, setSection] = useState<FocusSection>('all');
  const [query, setQuery] = useState('');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const countryNameByIso = new Map<string, string>();
  for (const c of countriesMeta) {
    countryNameByIso.set(c.iso3, c.name);
  }
  const getCountryName = (iso3: string) => countryNameByIso.get(iso3) ?? iso3;

  const toggleExpand = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const normalizedQuery = query.trim().toLowerCase();

  const powers = data?.powers ?? [];
  const filteredPowers = normalizedQuery
    ? powers.filter(
        (p) =>
          p.name.toLowerCase().includes(normalizedQuery) ||
          p.iso3.toLowerCase().includes(normalizedQuery) ||
          p.central_bank.toLowerCase().includes(normalizedQuery) ||
          (p.currency_code ?? '').toLowerCase().includes(normalizedQuery) ||
          p.official_links.some((l) => l.label.toLowerCase().includes(normalizedQuery))
      )
    : powers;

  const blocs = data?.blocs ?? [];
  const filteredBlocs = normalizedQuery
    ? blocs.filter(
        (b) =>
          b.name.toLowerCase().includes(normalizedQuery) ||
          b.short_name.toLowerCase().includes(normalizedQuery) ||
          b.headquarters.toLowerCase().includes(normalizedQuery) ||
          (b.mandate_focus ?? '').toLowerCase().includes(normalizedQuery) ||
          b.summary.toLowerCase().includes(normalizedQuery) ||
          b.member_iso3s.some(
            (m) =>
              m.toLowerCase().includes(normalizedQuery) ||
              getCountryName(m).toLowerCase().includes(normalizedQuery)
          )
      )
    : blocs;

  const filteredCurrencyZones = normalizedQuery
    ? CURRENCY_ZONES.filter(
        (z) =>
          z.name.toLowerCase().includes(normalizedQuery) ||
          z.shortName.toLowerCase().includes(normalizedQuery) ||
          z.headquarters.toLowerCase().includes(normalizedQuery) ||
          z.mandateFocus.toLowerCase().includes(normalizedQuery) ||
          z.currencyLabel.toLowerCase().includes(normalizedQuery) ||
          z.description.toLowerCase().includes(normalizedQuery) ||
          z.memberIso3s.some(
            (m) =>
              m.toLowerCase().includes(normalizedQuery) ||
              getCountryName(m).toLowerCase().includes(normalizedQuery)
          )
      )
    : CURRENCY_ZONES;

  const globalInstitutions = data?.global_institutions ?? [];
  const filteredGlobal = normalizedQuery
    ? globalInstitutions.filter(
        (g) =>
          g.name.toLowerCase().includes(normalizedQuery) ||
          g.short_name.toLowerCase().includes(normalizedQuery) ||
          g.mandate.toLowerCase().includes(normalizedQuery)
      )
    : globalInstitutions;

  const showPowers = section === 'all' || section === 'powers';
  const showBlocs = section === 'all' || section === 'blocs';
  const showGlobal = section === 'all' || section === 'global';

  return (
    <div data-testid="powers-blocs-view" className="space-y-5">
      <div className="rounded-xl border border-border bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-primary uppercase">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Multi-Source Sovereign &amp; Multilateral Directory</span>
            </div>
            <h1 className="font-display mt-1 text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
              Major Powers, Regional Blocs &amp; Global Institutions
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Live macro indicators and spot FX backed by World Bank Open Data, IMF DataMapper, ExchangeRate-API, Frankfurter (ECB), and Wikidata &mdash; paired with verified direct portals and Leaders &amp; Banks map overlays.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="gap-1.5"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`}
              />
              Refresh Live Feed
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Views' },
                { id: 'powers', label: 'Major Powers' },
                { id: 'blocs', label: 'Regional Blocs & Currency Zones' },
                { id: 'global', label: 'UN, ICJ & Global Bodies' },
              ] as const
            ).map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-[#f8f6f1] text-foreground hover:border-primary/40 hover:bg-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              maxLength={80}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter India, EU, NATO, OPEC, Eurozone, USD, UN..."
              aria-label="Filter powers, regional blocs, and currency zones"
              className="h-9 w-full rounded-md border border-border bg-[#f8f6f1] pr-8 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-white focus:outline-none sm:h-8"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear filter query"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-xl border border-border bg-white/80"
            />
          ))}
        </div>
      ) : isError || !data ? (
        <div className="rounded-xl border border-amber-600/25 bg-amber-50 p-6 text-center">
          <p className="text-sm font-medium text-amber-900">
            Unable to load live institutional metrics right now.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="mt-3"
          >
            Try Again
          </Button>
        </div>
      ) : (
        <>
          {showPowers && (
            <section aria-label="Major Powers" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-primary" />
                  <h2 className="font-display text-xl font-medium text-foreground">
                    Major Powers &amp; Monetary Anchors
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  FX: {data.fx_source} &bull; {data.provenance.observation_date ?? 'N/A'}
                </span>
              </div>

              {filteredPowers.length === 0 ? (
                <div className="rounded-xl border border-border bg-white p-5 text-sm text-muted-foreground">
                  No major powers matched your filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredPowers.map((power) => (
                    <div
                      key={power.iso3}
                      data-testid={`power-card-${power.iso3}`}
                      className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-border bg-white p-4 shadow-2xs"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3 border-b border-border/80 pb-3">
                          <div className="flex min-w-0 items-center gap-3">
                            {power.flag_svg && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={power.flag_svg}
                                alt={`${power.name} flag`}
                                className="h-8 w-12 shrink-0 rounded border border-border object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <h3 className="font-display truncate text-lg font-medium text-foreground">
                                {power.name}
                              </h3>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {power.capital} &bull; {power.role_summary}
                              </p>
                            </div>
                          </div>

                          {power.currency_code && (
                            <span className="shrink-0 rounded-md border border-primary/25 bg-accent px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                              {power.currency_code}
                            </span>
                          )}
                        </div>

                        <div className="rounded-lg border border-border/80 bg-[#f8f6f1] px-3 py-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-muted-foreground">Central Bank</span>
                            <span className="text-right font-medium text-foreground">
                              {power.central_bank}
                            </span>
                          </div>
                          {power.currency_code && (
                            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-1">
                              <span className="text-muted-foreground">Spot vs USD</span>
                              <span className="font-mono font-semibold text-primary tabular-nums">
                                {power.currency_code === 'USD'
                                  ? '1.0000 USD'
                                  : power.rate_per_usd
                                  ? `1 USD = ${Number(power.rate_per_usd).toFixed(4)} ${power.currency_code}`
                                  : 'Unavailable'}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-lg border border-border/80 bg-[#f8f6f1] p-2">
                            <div className="text-[10px] text-muted-foreground">
                              GDP ({power.indicators.gdp_usd.year ?? 'N/A'})
                            </div>
                            <div className="font-mono font-semibold text-foreground tabular-nums">
                              {formatCompactUsd(power.indicators.gdp_usd.value)}
                            </div>
                          </div>
                          <div className="rounded-lg border border-border/80 bg-[#f8f6f1] p-2">
                            <div className="text-[10px] text-muted-foreground">
                              GDP / Capita ({power.indicators.gdp_per_capita_usd.year ?? 'N/A'})
                            </div>
                            <div className="font-mono font-semibold text-foreground tabular-nums">
                              {formatCompactUsd(power.indicators.gdp_per_capita_usd.value)}
                            </div>
                          </div>
                          <div className="rounded-lg border border-border/80 bg-[#f8f6f1] p-2">
                            <div className="text-[10px] text-muted-foreground">
                              Inflation ({power.indicators.inflation_pct.year ?? 'N/A'})
                            </div>
                            <div className="font-mono font-semibold text-foreground tabular-nums">
                              {power.indicators.inflation_pct.value !== null
                                ? `${power.indicators.inflation_pct.value.toFixed(2)}%`
                                : 'N/A'}
                            </div>
                          </div>
                          <div className="rounded-lg border border-border/80 bg-[#f8f6f1] p-2">
                            <div className="text-[10px] text-muted-foreground">
                              Population ({power.indicators.population.year ?? 'N/A'})
                            </div>
                            <div className="font-mono font-semibold text-foreground tabular-nums">
                              {formatCompactCount(power.indicators.population.value)}
                            </div>
                          </div>
                        </div>

                        {power.official_links.length > 0 && (
                          <div>
                            <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                              Verified Official Websites
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {power.official_links.map((link) => (
                                <a
                                  key={link.url}
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md border border-border bg-[#f8f6f1] px-2 py-1 text-[11px] font-medium text-primary transition-colors hover:border-primary/40 hover:bg-accent"
                                >
                                  <span>{link.label}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3">
                        <span className="truncate font-mono text-[10px] text-muted-foreground">
                          {power.macro_source}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenCountryInfo(power.iso3)}
                            className="h-7 gap-1 px-2 text-xs"
                          >
                            <BarChart3 className="h-3 w-3" />
                            10Y Macro
                          </Button>
                          {power.currency_code && (
                            <Button
                              size="sm"
                              onClick={() => onConvertCurrency(power.currency_code!)}
                              className="h-7 gap-1 px-2 text-xs"
                            >
                              <ArrowRightLeft className="h-3 w-3" />
                              Convert
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {showBlocs && (
            <section aria-label="Regional Blocs" className="space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe2 className="h-4 w-4 text-primary" />
                    <h2 className="font-display text-xl font-medium text-foreground">
                      Regional &amp; Geopolitical Blocs ({filteredBlocs.length})
                    </h2>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Highlighting opens directly on Leaders &amp; Banks map with member names &amp; HQ
                  </span>
                </div>

                {filteredBlocs.length === 0 ? (
                  <div className="rounded-xl border border-border bg-white p-5 text-sm text-muted-foreground">
                    No regional blocs matched your filter.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {filteredBlocs.map((bloc) => {
                      const isExpanded = Boolean(expandedCards[bloc.id]);
                      const visibleMembers = isExpanded
                        ? bloc.member_iso3s
                        : bloc.member_iso3s.slice(0, 10);

                      return (
                        <div
                          key={bloc.id}
                          data-testid={`bloc-card-${bloc.id}`}
                          className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-border bg-white p-4 shadow-2xs"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-3 border-b border-border/80 pb-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded-md border border-primary/25 bg-accent px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                                    {bloc.short_name}
                                  </span>
                                  <h3 className="font-display text-lg font-medium text-foreground">
                                    {bloc.name}
                                  </h3>
                                </div>
                                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                                  <span className="inline-flex items-center gap-1 font-medium text-[#9A3412]">
                                    <MapPin className="h-3 w-3 shrink-0" />
                                    HQ: {bloc.headquarters}
                                  </span>
                                  <span>&bull;</span>
                                  <span>{bloc.member_iso3s.length} member states</span>
                                  {bloc.founded_year && (
                                    <>
                                      <span>&bull;</span>
                                      <span>Founded {bloc.founded_year}</span>
                                    </>
                                  )}
                                </p>
                              </div>

                              {bloc.primary_currency && bloc.primary_rate_per_usd && (
                                <div className="shrink-0 text-right font-mono text-xs font-semibold text-primary">
                                  1 USD = {Number(bloc.primary_rate_per_usd).toFixed(4)}{' '}
                                  {bloc.primary_currency}
                                </div>
                              )}
                            </div>

                            {bloc.mandate_focus && (
                              <div className="rounded-md border border-border/70 bg-[#f8f6f1] px-2.5 py-1.5 text-[11px] text-foreground">
                                <span className="font-semibold text-primary">Mandate: </span>
                                {bloc.mandate_focus}
                              </div>
                            )}

                            <p className="text-xs leading-relaxed text-muted-foreground">
                              {bloc.summary}
                            </p>

                            {bloc.macro_aggregate && (
                              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                                <div className="rounded-lg border border-border/80 bg-[#f8f6f1] p-2">
                                  <div className="text-[10px] text-muted-foreground">
                                    Aggregate GDP ({bloc.macro_aggregate.gdp_usd.year ?? 'N/A'})
                                  </div>
                                  <div className="font-mono font-semibold text-foreground tabular-nums">
                                    {formatCompactUsd(bloc.macro_aggregate.gdp_usd.value)}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-border/80 bg-[#f8f6f1] p-2">
                                  <div className="text-[10px] text-muted-foreground">
                                    GDP / Capita
                                  </div>
                                  <div className="font-mono font-semibold text-foreground tabular-nums">
                                    {formatCompactUsd(bloc.macro_aggregate.gdp_per_capita_usd.value)}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-border/80 bg-[#f8f6f1] p-2">
                                  <div className="text-[10px] text-muted-foreground">
                                    Inflation
                                  </div>
                                  <div className="font-mono font-semibold text-foreground tabular-nums">
                                    {bloc.macro_aggregate.inflation_pct.value !== null
                                      ? `${bloc.macro_aggregate.inflation_pct.value.toFixed(2)}%`
                                      : 'N/A'}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-border/80 bg-[#f8f6f1] p-2">
                                  <div className="text-[10px] text-muted-foreground">
                                    Population
                                  </div>
                                  <div className="font-mono font-semibold text-foreground tabular-nums">
                                    {formatCompactCount(bloc.macro_aggregate.population.value)}
                                  </div>
                                </div>
                              </div>
                            )}

                            <div>
                              <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                                Member Currencies vs USD (Click to Convert)
                              </div>
                              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                                {bloc.member_currencies.slice(0, 6).map((c) => (
                                  <button
                                    key={c.code}
                                    type="button"
                                    onClick={() => onConvertCurrency(c.code)}
                                    className="flex items-center justify-between rounded-md border border-border bg-[#f8f6f1] px-2 py-1 text-left font-mono text-[11px] transition-colors hover:border-primary/40 hover:bg-accent"
                                  >
                                    <span className="font-semibold text-foreground">{c.code}</span>
                                    <span className="text-muted-foreground tabular-nums">
                                      {c.rate_per_usd ? Number(c.rate_per_usd).toFixed(2) : 'N/A'}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">
                                Member Countries (Click for 10Y Macro)
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {visibleMembers.map((iso) => (
                                  <button
                                    key={iso}
                                    type="button"
                                    onClick={() => onOpenCountryInfo(iso)}
                                    className="rounded-md border border-border bg-white px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary"
                                  >
                                    {getCountryName(iso)}{' '}
                                    <span className="font-mono text-[10px] text-muted-foreground">
                                      ({iso})
                                    </span>
                                  </button>
                                ))}
                                {bloc.member_iso3s.length > 10 && (
                                  <button
                                    type="button"
                                    onClick={() => toggleExpand(bloc.id)}
                                    className="rounded-md border border-dashed border-primary/40 px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-accent"
                                  >
                                    {isExpanded
                                      ? 'Show less'
                                      : `+${bloc.member_iso3s.length - 10} more countries`}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3">
                            <div className="flex flex-wrap gap-1.5">
                              {bloc.official_links.map((link) => (
                                <a
                                  key={link.url}
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md border border-border bg-[#f8f6f1] px-2.5 py-1 text-[11px] font-medium text-primary transition-colors hover:border-primary/40 hover:bg-accent"
                                >
                                  <span>{link.label}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </a>
                              ))}
                            </div>

                            <Button
                              size="sm"
                              data-testid={`highlight-bloc-${bloc.id}`}
                              onClick={() => onHighlightZoneOnMap(bloc.id)}
                              className="h-8 gap-1 px-3 text-xs sm:h-7"
                            >
                              <MapPin className="h-3 w-3" />
                              Highlight on Map
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {filteredCurrencyZones.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <h3 className="font-display text-lg font-medium text-foreground">
                      Currency &amp; Monetary Zones ({filteredCurrencyZones.length})
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredCurrencyZones.map((zone) => {
                      const zoneExpanded = Boolean(expandedCards[zone.id]);
                      const visibleMembers = zoneExpanded
                        ? zone.memberIso3s
                        : zone.memberIso3s.slice(0, 8);

                      return (
                        <div
                          key={zone.id}
                          data-testid={`currency-zone-card-${zone.id}`}
                          className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-border bg-white p-4 shadow-2xs"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2 border-b border-border/80 pb-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${zone.swatchClass}`}
                                  />
                                  <h4 className="font-display text-base font-medium text-foreground">
                                    {zone.name}
                                  </h4>
                                </div>
                                <p className="mt-0.5 text-[11px] font-medium text-[#9A3412]">
                                  HQ: {zone.headquarters} &bull; Est. {zone.foundedYear}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-md border border-border bg-[#f8f6f1] px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                                {zone.memberIso3s.length} states
                              </span>
                            </div>

                            <div className="font-mono text-[11px] font-medium text-primary">
                              {zone.currencyLabel}
                            </div>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              {zone.description}
                            </p>

                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {visibleMembers.map((iso) => (
                                <button
                                  key={iso}
                                  type="button"
                                  onClick={() => onOpenCountryInfo(iso)}
                                  className="rounded border border-border bg-[#f8f6f1] px-1.5 py-0.5 text-[10px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary"
                                >
                                  {getCountryName(iso)}
                                </button>
                              ))}
                              {zone.memberIso3s.length > 8 && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpand(zone.id)}
                                  className="rounded border border-dashed border-primary/40 px-1.5 py-0.5 text-[10px] font-medium text-primary hover:bg-accent"
                                >
                                  {zoneExpanded
                                    ? 'Less'
                                    : `+${zone.memberIso3s.length - 8}`}
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/80 pt-3">
                            <span className="truncate text-[11px] text-muted-foreground">
                              {zone.mandateFocus}
                            </span>
                            <Button
                              size="sm"
                              data-testid={`highlight-zone-${zone.id}`}
                              onClick={() => onHighlightZoneOnMap(zone.id)}
                              className="h-8 shrink-0 gap-1 px-2.5 text-xs sm:h-7"
                            >
                              <MapPin className="h-3 w-3" />
                              Highlight on Map
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {showGlobal && (
            <section aria-label="Global Institutions" className="space-y-3">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-primary" />
                <h2 className="font-display text-xl font-medium text-foreground">
                  Global Institutions (UN, ICJ, IMF, World Bank, BIS &amp; WTO)
                </h2>
              </div>

              {filteredGlobal.length === 0 ? (
                <div className="rounded-xl border border-border bg-white p-5 text-sm text-muted-foreground">
                  No global institutions matched your filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredGlobal.map((inst) => (
                    <div
                      key={inst.id}
                      data-testid={`institution-card-${inst.id}`}
                      className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-border bg-white p-4 shadow-2xs"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2 border-b border-border/80 pb-2.5">
                          <div>
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-primary" />
                              <h3 className="font-display text-lg font-medium text-foreground">
                                {inst.name}
                              </h3>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              HQ: {inst.headquarters}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md border border-border bg-[#f8f6f1] px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                            {inst.short_name}
                          </span>
                        </div>

                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {inst.mandate}
                        </p>

                        <div className="rounded-lg border border-primary/20 bg-[#f6f4ee] p-2.5 text-[11px]">
                          <div className="font-medium text-primary">
                            BorderLess Data Integration
                          </div>
                          <div className="mt-0.5 text-foreground/90">
                            {inst.borderless_integration}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border/80 pt-3">
                        {inst.official_links.map((link) => (
                          <a
                            key={link.url}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-[#f8f6f1] px-2 py-1 text-[11px] font-medium text-primary transition-colors hover:border-primary/40 hover:bg-accent"
                          >
                            <span>{link.label}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
