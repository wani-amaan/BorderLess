'use client';

import {
  Globe2,
  Info,
  Map as MapIcon,
  Minus,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { Component, type ReactNode, useMemo, useState } from 'react';
import type { MapZoomCommand } from '@/components/globe/EarthCanvas';
import {
  FLAT_MAP_H,
  FLAT_MAP_W,
  FlatMapFallback,
} from '@/components/globe/FlatMapFallback';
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
    <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
      Loading 3D Atlas...
    </div>
  ),
});

class GlobeErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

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

const DEFAULT_2D_CENTER = { x: FLAT_MAP_W / 2, y: FLAT_MAP_H / 2 };

function projectFlat(lng: number, lat: number): { x: number; y: number } {
  return {
    x: ((lng + 180) / 360) * FLAT_MAP_W,
    y: ((90 - lat) / 180) * FLAT_MAP_H,
  };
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
  const [zoomCommand, setZoomCommand] = useState<MapZoomCommand | null>(null);
  const [zoom2D, setZoom2D] = useState(1);
  const [center2D, setCenter2D] = useState(DEFAULT_2D_CENTER);
  const [hasPanned2D, setHasPanned2D] = useState(false);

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

  const applyZoom2D = (nextZoomRaw: number) => {
    const next = Math.max(1, Math.min(6, Number(nextZoomRaw.toFixed(2))));
    if (next <= 1) {
      setZoom2D(1);
      setCenter2D(DEFAULT_2D_CENTER);
      setHasPanned2D(false);
      return;
    }
    if (zoom2D <= 1 && !hasPanned2D) {
      const target =
        selectedCountry ?? (mode === 'converter' ? fromCountry : null);
      if (target) {
        setCenter2D(projectFlat(target.lng, target.lat));
      }
    }
    setZoom2D(next);
  };

  const issueZoom = (type: 'in' | 'out' | 'reset') => {
    if (show2D) {
      if (type === 'in') {
        applyZoom2D(zoom2D * 1.45);
      } else if (type === 'out') {
        applyZoom2D(zoom2D / 1.45);
      } else {
        setZoom2D(1);
        setCenter2D(DEFAULT_2D_CENTER);
        setHasPanned2D(false);
      }
      return;
    }
    setZoomCommand((prev) => ({ seq: (prev?.seq ?? 0) + 1, type }));
  };

  const flatFallbackNode = (
    <FlatMapFallback
      features={features}
      fromIso3={mode === 'converter' ? fromCountry?.iso3 ?? null : null}
      toIso3={mode === 'converter' ? toCountry?.iso3 ?? null : null}
      selectedIso3={selectedIso3}
      fromCountry={mode === 'converter' ? fromCountry : null}
      toCountry={mode === 'converter' ? toCountry : null}
      zoom={zoom2D}
      center={center2D}
      onCenterChange={(next) => {
        setHasPanned2D(true);
        setCenter2D(next);
      }}
      onWheelZoom={(factor) => applyZoom2D(zoom2D * factor)}
      onSelectIso3={setSelectedIso3}
    />
  );

  return (
    <div
      className={`surface-elevated relative flex w-full flex-col overflow-hidden rounded-xl border border-border bg-[radial-gradient(circle_at_center,#eef4f8_0%,#d7e4ee_100%)] ${
        mode === 'leaders'
          ? 'h-[500px] sm:h-[560px] lg:h-[600px]'
          : 'h-[370px] sm:h-[440px] lg:h-[540px]'
      }`}
    >
      {/* Top overlay bar */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2">
        {mode === 'converter' ? (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-lg border border-border bg-white/95 px-3 py-1.5 text-xs text-foreground shadow-xs backdrop-blur-sm">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-[#0F4C5C]" />
              {fromCountry?.name ?? fromCurrency}
            </span>
            <span className="text-muted-foreground">{'\u2192'}</span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-[#15803D]" />
              {toCountry?.name ?? toCurrency}
            </span>
          </div>
        ) : (
          <div className="pointer-events-auto relative w-64 sm:w-80">
            <div className="flex items-center gap-2 rounded-lg border border-border bg-white/96 px-3 py-1.5 text-xs shadow-xs focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
              <Search className="h-3.5 w-3.5 shrink-0 text-primary" />
              <input
                type="text"
                value={leaderSearch}
                onChange={(e) => setLeaderSearch(e.target.value)}
                placeholder="Jump to country (e.g. India, USA)..."
                aria-label="Jump to country on Leaders & Banks atlas"
                className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {leaderSearch && (
                <button
                  type="button"
                  aria-label="Clear country search"
                  onClick={() => setLeaderSearch('')}
                  className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            {filteredLeaderMatches.length > 0 && (
              <ul className="absolute right-0 left-0 mt-1 overflow-hidden rounded-lg border border-border bg-white p-1 shadow-lg">
                {filteredLeaderMatches.map((c) => (
                  <li key={c.iso3}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedIso3(c.iso3);
                        setLeaderSearch('');
                        if (show2D) {
                          setCenter2D(projectFlat(c.lng, c.lat));
                          setHasPanned2D(true);
                        }
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-secondary"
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

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="flex items-center overflow-hidden rounded-lg border border-border bg-white/95 shadow-xs backdrop-blur-sm">
            <button
              type="button"
              aria-label="Zoom in map"
              onClick={() => issueZoom('in')}
              className="p-1.5 text-foreground transition-colors hover:bg-secondary"
              title="Zoom in"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Zoom out map"
              onClick={() => issueZoom('out')}
              className="border-x border-border p-1.5 text-foreground transition-colors hover:bg-secondary"
              title="Zoom out"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Reset map view"
              onClick={() => issueZoom('reset')}
              className="p-1.5 text-foreground transition-colors hover:bg-secondary"
              title="Reset view"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            data-testid="toggle-map-mode"
            onClick={() => setViewMode(show2D ? '3d' : '2d')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-white"
            title="Switch between 3D Earth and 2D Map"
          >
            {show2D ? (
              <>
                <Globe2 className="h-3.5 w-3.5 text-primary" />
                <span>3D Globe</span>
              </>
            ) : (
              <>
                <MapIcon className="h-3.5 w-3.5 text-[#15803D]" />
                <span>2D Map</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Canvas / Fallback */}
      <div className="h-full w-full">
        {geoLoading || !isClient ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
            <div className="h-8 w-8 animate-pulse rounded-full border border-primary/30 bg-white/70" />
            <span>Loading world geometry...</span>
          </div>
        ) : show2D ? (
          flatFallbackNode
        ) : (
          <GlobeErrorBoundary fallback={flatFallbackNode}>
            <EarthCanvas
              features={features}
              fromIso3={mode === 'converter' ? fromCountry?.iso3 ?? null : null}
              toIso3={mode === 'converter' ? toCountry?.iso3 ?? null : null}
              selectedIso3={selectedIso3}
              fromCountry={mode === 'converter' ? fromCountry : null}
              toCountry={mode === 'converter' ? toCountry : null}
              focusCountry={selectedCountry ?? (mode === 'converter' ? fromCountry : null)}
              zoomCommand={zoomCommand}
              onSelectIso3={setSelectedIso3}
            />
          </GlobeErrorBoundary>
        )}
      </div>

      {/* Mode 1: Converter Action Bar */}
      {mode === 'converter' && selectedCountry && (
        <div
          data-testid="globe-country-action-bar"
          className="absolute right-3 bottom-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-white/96 px-3.5 py-2.5 shadow-md backdrop-blur-sm"
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <span className="font-display text-base font-medium text-[#9A3412]">
              {selectedCountry.name}
            </span>
            <span className="rounded border border-border bg-[#f6f4ee] px-1.5 py-0.5 font-mono text-xs text-foreground">
              {selectedCountry.currency_code ?? 'No Currency'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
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
              variant="outline"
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
              className="ml-1 rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Leaders & Banks HUD Card */}
      {mode === 'leaders' && (
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-20 flex items-end justify-between gap-3 sm:left-auto">
          {selectedCountry ? (
            <GovernanceHudCard
              country={selectedCountry}
              onClose={() => setSelectedIso3(null)}
              onConvertCurrency={onConvertFromAtlas}
            />
          ) : (
            <div className="pointer-events-auto rounded-lg border border-border bg-white/95 px-3.5 py-2 text-xs text-foreground shadow-sm">
              Click any country on the map or search above to view its Head of
              State, Head of Government, Central Bank, and official links.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
