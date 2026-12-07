'use client';

import { Globe2, Info, Map as MapIcon, Search, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { FlatMapFallback } from '@/components/globe/FlatMapFallback';
import { GovernanceHudCard } from '@/components/leaders/GovernanceHudCard';
import { Button } from '@/components/ui/button';
import {
  type CountryMetaItem,
  findPrimaryCountryForCurrency,
} from '@/lib/data/geoCurrency';
import { useCountriesGeo, useCountryMetaList } from '@/lib/hooks/useBorderlessApi';
import { useIsClient } from '@/lib/hooks/useLocalPrefs';

const EarthCanvas = dynamic(() => import('@/components/globe/EarthCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
      Loading 3D Earth...
    </div>
  ),
});

function hasWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

interface GlobeWorkspaceProps {
  mode: 'converter' | 'leaders';
  fromCurrency: string;
  toCurrency: string;
  onSetFromCurrency: (code: string) => void;
  onSetToCurrency: (code: string) => void;
  onOpenCountryInfo: (iso3: string) => void;
  onConvertFromAtlas: (currencyCode: string) => void;
}

export function GlobeWorkspace({
  mode,
  fromCurrency,
  toCurrency,
  onSetFromCurrency,
  onSetToCurrency,
  onOpenCountryInfo,
  onConvertFromAtlas,
}: GlobeWorkspaceProps) {
  const isClient = useIsClient();
  const { data: geo, isLoading: geoLoading } = useCountriesGeo();
  const { data: countriesMeta = [] } = useCountryMetaList();

  const [viewMode, setViewMode] = useState<'auto' | '3d' | '2d'>('auto');
  const [selectedIso3, setSelectedIso3] = useState<string | null>(null);
  const [leaderSearch, setLeaderSearch] = useState('');

  const webglReady = useMemo(() => (isClient ? hasWebGL() : false), [isClient]);
  const isNarrowMobile = useMemo(
    () => (isClient ? window.innerWidth < 768 : false),
    [isClient]
  );

  const show2D =
    viewMode === '2d' ||
    (viewMode === 'auto' && (!webglReady || isNarrowMobile));

  const fromCountry = useMemo(
    () => findPrimaryCountryForCurrency(fromCurrency, countriesMeta),
    [fromCurrency, countriesMeta]
  );

  const toCountry = useMemo(
    () => findPrimaryCountryForCurrency(toCurrency, countriesMeta),
    [toCurrency, countriesMeta]
  );

  const selectedCountry: CountryMetaItem | null = useMemo(
    () => countriesMeta.find((c) => c.iso3 === selectedIso3) ?? null,
    [countriesMeta, selectedIso3]
  );

  const filteredLeaderMatches = useMemo(() => {
    const q = leaderSearch.trim().toLowerCase();
    if (!q) return [];
    return countriesMeta
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) || c.iso3.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [countriesMeta, leaderSearch]);

  const features = geo?.features ?? [];

  return (
    <div
      className={`relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card/80 shadow-xl ${
        mode === 'leaders'
          ? 'h-[520px] sm:h-[580px] lg:h-[630px]'
          : 'h-[380px] sm:h-[460px] lg:h-[580px]'
      }`}
    >
      {/* Top bar inside globe */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2">
        {mode === 'converter' ? (
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-border bg-slate-950/80 px-3 py-1.5 text-xs backdrop-blur-md">
            <span className="flex items-center gap-1.5 text-cyan-300">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              From: {fromCountry?.name ?? fromCurrency}
            </span>
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              To: {toCountry?.name ?? toCurrency}
            </span>
          </div>
        ) : (
          <div className="pointer-events-auto relative w-64 sm:w-72">
            <div className="flex items-center gap-2 rounded-lg border border-border bg-slate-950/85 px-2.5 py-1.5 text-xs backdrop-blur-md">
              <Search className="h-3.5 w-3.5 text-cyan-400" />
              <input
                type="text"
                value={leaderSearch}
                onChange={(e) => setLeaderSearch(e.target.value)}
                placeholder="Jump to country (e.g. India, USA)..."
                aria-label="Jump to country on Leaders & Banks atlas"
                className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>
            {filteredLeaderMatches.length > 0 && (
              <ul className="absolute right-0 left-0 mt-1 overflow-hidden rounded-lg border border-border bg-slate-950/95 p-1 shadow-xl">
                {filteredLeaderMatches.map((c) => (
                  <li key={c.iso3}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedIso3(c.iso3);
                        setLeaderSearch('');
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-foreground hover:bg-secondary"
                    >
                      <span>{c.name}</span>
                      <span className="font-mono text-muted-foreground">
                        {c.iso3}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <button
          type="button"
          data-testid="toggle-map-mode"
          onClick={() => setViewMode(show2D ? '3d' : '2d')}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-border bg-slate-950/85 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md hover:border-cyan-500/40 hover:text-cyan-300"
          title="Switch between 3D Earth and 2D Map"
        >
          {show2D ? (
            <>
              <Globe2 className="h-3.5 w-3.5 text-cyan-400" />
              <span>3D Globe</span>
            </>
          ) : (
            <>
              <MapIcon className="h-3.5 w-3.5 text-emerald-400" />
              <span>2D Map</span>
            </>
          )}
        </button>
      </div>

      {/* Canvas / Fallback */}
      <div className="h-full w-full">
        {geoLoading || !isClient ? (
          <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
            Loading world geometry...
          </div>
        ) : show2D ? (
          <FlatMapFallback
            features={features}
            fromIso3={mode === 'converter' ? fromCountry?.iso3 ?? null : null}
            toIso3={mode === 'converter' ? toCountry?.iso3 ?? null : null}
            selectedIso3={selectedIso3}
            fromCountry={mode === 'converter' ? fromCountry : null}
            toCountry={mode === 'converter' ? toCountry : null}
            onSelectIso3={setSelectedIso3}
          />
        ) : (
          <EarthCanvas
            features={features}
            fromIso3={mode === 'converter' ? fromCountry?.iso3 ?? null : null}
            toIso3={mode === 'converter' ? toCountry?.iso3 ?? null : null}
            selectedIso3={selectedIso3}
            fromCountry={mode === 'converter' ? fromCountry : null}
            toCountry={mode === 'converter' ? toCountry : null}
            focusCountry={selectedCountry ?? (mode === 'converter' ? fromCountry : null)}
            onSelectIso3={setSelectedIso3}
          />
        )}
      </div>

      {/* Mode 1: Converter Action Bar */}
      {mode === 'converter' && selectedCountry && (
        <div
          data-testid="globe-country-action-bar"
          className="absolute right-3 bottom-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-slate-950/92 px-3.5 py-2.5 shadow-lg backdrop-blur-md"
        >
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-amber-300">
              {selectedCountry.name}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-slate-300">
              {selectedCountry.currency_code ?? 'No Currency'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              disabled={!selectedCountry.currency_code}
              onClick={() => {
                if (selectedCountry.currency_code) {
                  onSetFromCurrency(selectedCountry.currency_code);
                }
              }}
              className="h-7 px-2.5 text-xs"
            >
              Set as From
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!selectedCountry.currency_code}
              onClick={() => {
                if (selectedCountry.currency_code) {
                  onSetToCurrency(selectedCountry.currency_code);
                }
              }}
              className="h-7 px-2.5 text-xs"
            >
              Set as To
            </Button>
            <Button
              size="sm"
              variant="default"
              onClick={() => onOpenCountryInfo(selectedCountry.iso3)}
              className="h-7 gap-1 px-2.5 text-xs"
            >
              <Info className="h-3.5 w-3.5" />
              View Country Info
            </Button>
            <button
              type="button"
              aria-label="Close selected country bar"
              onClick={() => setSelectedIso3(null)}
              className="ml-1 rounded p-1 text-muted-foreground hover:bg-slate-800 hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Leaders & Banks Floating Glass HUD Card */}
      {mode === 'leaders' && (
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-20 flex items-end justify-between gap-3 sm:left-auto">
          {selectedCountry ? (
            <GovernanceHudCard
              country={selectedCountry}
              onClose={() => setSelectedIso3(null)}
              onConvertCurrency={onConvertFromAtlas}
            />
          ) : (
            <div className="pointer-events-auto rounded-xl border border-border bg-slate-950/85 px-4 py-2.5 text-xs text-slate-300 shadow-lg backdrop-blur-md">
              Click any country on the Earth (or search above) to view its Head
              of State, Head of Government, Central Bank, and currency rate.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
