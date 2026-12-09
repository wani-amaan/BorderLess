'use client';

import {
  Check,
  ChevronDown,
  Globe2,
  Info,
  Layers,
  Map as MapIcon,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import type { MapZoomCommand } from '@/components/globe/EarthCanvas';
import {
  FLAT_MAP_H,
  FLAT_MAP_W,
  FlatMapFallback,
  type ZoneHqMarker,
} from '@/components/globe/FlatMapFallback';
import { GovernanceHudCard } from '@/components/leaders/GovernanceHudCard';
import { Button } from '@/components/ui/button';
import {
  type CountryMetaItem,
  findPrimaryCountryForCurrency,
} from '@/lib/data/geoCurrency';
import {
  MAP_OVERLAY_ZONES,
  getMapOverlayZone,
} from '@/lib/data/officialSources';
import { useCountriesGeo, useCountryMetaList } from '@/lib/hooks/useBorderlessApi';
import { useIsClient } from '@/lib/hooks/useLocalPrefs';
import { useIsNarrowViewport } from '@/lib/hooks/useViewport';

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
    const gl =
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'));
    if (!gl) return false;
    const webgl = gl as WebGLRenderingContext;
    const ext = webgl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(webgl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(renderer)) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

interface GlobeWorkspaceProps {
  mode: 'converter' | 'leaders';
  fromCurrency: string;
  toCurrency: string;
  highlightedZoneId?: string | null;
  onHighlightedZoneChange?: (zoneId: string | null) => void;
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

const BLOC_ZONES = MAP_OVERLAY_ZONES.filter((z) => z.category === 'bloc');
const CURRENCY_ZONES = MAP_OVERLAY_ZONES.filter(
  (z) => z.category === 'currency_zone'
);

export function GlobeWorkspace({
  mode,
  fromCurrency,
  toCurrency,
  highlightedZoneId,
  onHighlightedZoneChange,
  onSetFromCurrency,
  onSetToCurrency,
  onOpenCountryInfo,
  onConvertFromAtlas,
}: GlobeWorkspaceProps) {
  const isClient = useIsClient();
  const { data: geo, isLoading: geoLoading } = useCountriesGeo();
  const { data: countriesMeta = [] } = useCountryMetaList();

  const [internalZoneId, setInternalZoneId] = useState<string | null>(null);
  const rawZoneId =
    highlightedZoneId !== undefined ? highlightedZoneId : internalZoneId;
  const setActiveZoneId = (nextId: string | null) => {
    if (onHighlightedZoneChange) {
      onHighlightedZoneChange(nextId);
    } else {
      setInternalZoneId(nextId);
    }
  };

  const showZoneControls = mode === 'leaders';

  const activeZone = useMemo(
    () => (showZoneControls ? getMapOverlayZone(rawZoneId) ?? null : null),
    [showZoneControls, rawZoneId]
  );

  const [viewMode, setViewMode] = useState<'auto' | '3d' | '2d'>('auto');
  const [selectedIso3, setSelectedIso3] = useState<string | null>(null);
  const [leaderSearch, setLeaderSearch] = useState('');
  const [zoneMenuOpen, setZoneMenuOpen] = useState(false);
  const [zoneQuery, setZoneQuery] = useState('');
  const zoneMenuRef = useRef<HTMLDivElement | null>(null);

  const [zoomCommand, setZoomCommand] = useState<MapZoomCommand | null>(null);
  const [zoom2D, setZoom2D] = useState<number>(() => {
    if (mode !== 'leaders') return 1;
    const initialZone = getMapOverlayZone(highlightedZoneId ?? null);
    return initialZone ? initialZone.zoom2D : 1;
  });
  const [center2D, setCenter2D] = useState<{ x: number; y: number }>(() => {
    if (mode !== 'leaders') return DEFAULT_2D_CENTER;
    const initialZone = getMapOverlayZone(highlightedZoneId ?? null);
    return initialZone
      ? projectFlat(initialZone.focusLng, initialZone.focusLat)
      : DEFAULT_2D_CENTER;
  });
  const [hasPanned2D, setHasPanned2D] = useState<boolean>(() => {
    if (mode !== 'leaders') return false;
    const initialZone = getMapOverlayZone(highlightedZoneId ?? null);
    return Boolean(initialZone && initialZone.zoom2D > 1);
  });
  const leaderSearchRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!zoneMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (zoneMenuRef.current && !zoneMenuRef.current.contains(e.target as Node)) {
        setZoneMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoneMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [zoneMenuOpen]);

  useEffect(() => {
    if (!leaderSearch.trim()) return;
    const onDocClick = (e: MouseEvent) => {
      if (
        leaderSearchRef.current &&
        !leaderSearchRef.current.contains(e.target as Node)
      ) {
        setLeaderSearch('');
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLeaderSearch('');
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [leaderSearch]);

  const webglReady = useMemo(() => (isClient ? hasWebGL() : false), [isClient]);
  const isNarrowMobile = useIsNarrowViewport();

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

  const normalizedZoneQuery = zoneQuery.trim().toLowerCase();
  const filteredBlocs = useMemo(() => {
    if (!normalizedZoneQuery) return BLOC_ZONES;
    return BLOC_ZONES.filter(
      (z) =>
        z.shortName.toLowerCase().includes(normalizedZoneQuery) ||
        z.name.toLowerCase().includes(normalizedZoneQuery) ||
        z.headquarters.toLowerCase().includes(normalizedZoneQuery) ||
        z.currencyLabel.toLowerCase().includes(normalizedZoneQuery)
    );
  }, [normalizedZoneQuery]);

  const filteredCurrencyZones = useMemo(() => {
    if (!normalizedZoneQuery) return CURRENCY_ZONES;
    return CURRENCY_ZONES.filter(
      (z) =>
        z.shortName.toLowerCase().includes(normalizedZoneQuery) ||
        z.name.toLowerCase().includes(normalizedZoneQuery) ||
        z.headquarters.toLowerCase().includes(normalizedZoneQuery) ||
        z.currencyLabel.toLowerCase().includes(normalizedZoneQuery)
    );
  }, [normalizedZoneQuery]);

  const features = geo?.features ?? [];

  const zoneFocus = useMemo(
    () =>
      activeZone
        ? {
            id: activeZone.id,
            lat: activeZone.focusLat,
            lng: activeZone.focusLng,
            altitude: activeZone.focusAltitude,
          }
        : null,
    [activeZone]
  );

  const zoneHq: ZoneHqMarker | null = useMemo(
    () =>
      activeZone && activeZone.hqCoords
        ? {
            label: activeZone.headquarters,
            lat: activeZone.hqCoords[0],
            lng: activeZone.hqCoords[1],
          }
        : null,
    [activeZone]
  );

  const handleSelectZone = (nextId: string | null) => {
    setZoneMenuOpen(false);
    setZoneQuery('');
    setActiveZoneId(nextId);
    const nextZone = getMapOverlayZone(nextId);
    if (nextZone) {
      setZoom2D(nextZone.zoom2D);
      setCenter2D(projectFlat(nextZone.focusLng, nextZone.focusLat));
      setHasPanned2D(nextZone.zoom2D > 1);
    } else {
      setZoom2D(1);
      setCenter2D(DEFAULT_2D_CENTER);
      setHasPanned2D(false);
    }
  };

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
        selectedCountry ??
        (activeZone
          ? { lat: activeZone.focusLat, lng: activeZone.focusLng }
          : mode === 'converter'
          ? fromCountry
          : null);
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
      zoneMemberIso3s={activeZone?.memberIso3s ?? []}
      zoneFillColor={activeZone?.fillColor ?? null}
      zoneStrokeColor={activeZone?.strokeColor ?? null}
      zoneHq={zoneHq}
      countriesMeta={countriesMeta}
      zoom={mode === 'leaders' ? zoom2D : Math.max(1, zoom2D)}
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
    <div className="relative flex w-full flex-col gap-3 md:block">
      <div
        className={`surface-elevated relative flex w-full flex-col overflow-hidden rounded-xl border border-border bg-[radial-gradient(circle_at_center,#eef4f8_0%,#d7e4ee_100%)] ${
          mode === 'leaders'
            ? 'h-[320px] min-h-[250px] max-h-[65dvh] sm:h-[440px] md:h-[550px] md:max-h-none lg:h-[600px]'
            : 'h-[290px] min-h-[240px] max-h-[60dvh] sm:h-[420px] md:h-[460px] md:max-h-none lg:h-[540px]'
        }`}
      >
        {/* Top overlay bar */}
        <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {mode === 'converter' ? (
              <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-border bg-white/95 px-3 py-1.5 text-xs text-foreground shadow-xs backdrop-blur-sm">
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
              <div ref={leaderSearchRef} className="pointer-events-auto relative z-40 w-full sm:w-72 md:w-80">
                <div className="flex items-center gap-2 rounded-lg border border-border bg-white/96 px-3 py-1.5 text-xs shadow-xs focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                  <Search className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <input
                    type="text"
                    value={leaderSearch}
                    onChange={(e) => setLeaderSearch(e.target.value)}
                    placeholder="Jump to country (e.g. India, USA)..."
                    maxLength={80}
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
                  <ul className="absolute right-0 left-0 z-40 mt-1 overflow-hidden rounded-lg border border-border bg-white p-1 shadow-lg">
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

            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {/* Blocs & Currency Zones Selector — shown ONLY on Leaders & Banks */}
              {showZoneControls && (
                <div ref={zoneMenuRef} className="relative z-30">
                  <button
                    type="button"
                    data-testid="zone-selector-trigger"
                    onClick={() => {
                      setZoneQuery('');
                      setZoneMenuOpen((open) => !open);
                    }}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-xs backdrop-blur-sm transition-colors sm:min-h-0 sm:px-3 ${
                      activeZone
                        ? 'border-primary bg-primary text-white hover:bg-primary/90'
                        : 'border-border bg-white/95 text-foreground hover:bg-white'
                    }`}
                    title="Highlight regional blocs, currency zones, and organization headquarters"
                  >
                    <Layers className="h-3.5 w-3.5 shrink-0" />
                    <span>{activeZone ? activeZone.shortName : 'Blocs & Zones'}</span>
                    <ChevronDown
                      className={`h-3 w-3 shrink-0 opacity-80 transition-transform ${
                        zoneMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {zoneMenuOpen && (
                    <div
                      data-testid="zone-selector-menu"
                      className="absolute left-0 max-w-[calc(100vw-2rem)] sm:right-0 sm:left-auto z-30 mt-1.5 w-72 max-w-[88vw] overflow-hidden rounded-xl border border-border bg-white text-xs shadow-xl sm:w-80"
                    >
                      <div className="flex items-center gap-2 border-b border-border bg-[#faf9f6] px-3 py-2">
                        <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <input
                          type="text"
                          autoFocus
                          value={zoneQuery}
                          onChange={(e) => setZoneQuery(e.target.value)}
                          placeholder="Search blocs, HQ, or currency zones..."
                          maxLength={80}
                            aria-label="Search regional blocs and currency zones"
                          className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                        />
                        {zoneQuery && (
                          <button
                            type="button"
                            aria-label="Clear filter"
                            onClick={() => setZoneQuery('')}
                            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>

                      <div className="max-h-[min(19rem,52dvh)] overflow-y-auto overscroll-contain p-1.5">
                        {activeZone && (
                          <button
                            type="button"
                            data-testid="zone-option-clear"
                            onClick={() => handleSelectZone(null)}
                            className="mb-1.5 flex w-full items-center justify-between border-b border-border/80 px-2.5 pt-1 pb-2 text-left font-medium text-destructive transition-colors hover:bg-red-50/70"
                          >
                            <span>Clear Map Highlight</span>
                            <X className="h-3.5 w-3.5 shrink-0" />
                          </button>
                        )}

                        {filteredBlocs.length > 0 && (
                          <>
                            <div className="px-2.5 pt-1 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                              Regional Blocs ({filteredBlocs.length})
                            </div>
                            {filteredBlocs.map((zone) => {
                              const selected = activeZone?.id === zone.id;
                              return (
                                <button
                                  key={zone.id}
                                  type="button"
                                  data-testid={`zone-option-${zone.id}`}
                                  onClick={() =>
                                    handleSelectZone(selected ? null : zone.id)
                                  }
                                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition-colors ${
                                    selected
                                      ? 'bg-accent font-medium text-primary'
                                      : 'text-foreground hover:bg-[#f6f4ee]'
                                  }`}
                                >
                                  <span className="flex min-w-0 flex-1 items-center gap-2">
                                    <span
                                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${zone.swatchClass}`}
                                    />
                                    <span className="min-w-0 flex-1 truncate">
                                      <span className="font-semibold">{zone.shortName}</span>
                                      <span className="ml-1.5 text-[11px] text-muted-foreground">
                                        {zone.name}
                                      </span>
                                    </span>
                                  </span>
                                  <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                                    <span>{zone.memberIso3s.length}</span>
                                    {selected && (
                                      <Check className="h-3.5 w-3.5 text-primary" />
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </>
                        )}

                        {filteredCurrencyZones.length > 0 && (
                          <>
                            <div className="mt-1.5 border-t border-border/80 px-2.5 pt-2 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                              Currency Zones ({filteredCurrencyZones.length})
                            </div>
                            {filteredCurrencyZones.map((zone) => {
                              const selected = activeZone?.id === zone.id;
                              return (
                                <button
                                  key={zone.id}
                                  type="button"
                                  data-testid={`zone-option-${zone.id}`}
                                  onClick={() =>
                                    handleSelectZone(selected ? null : zone.id)
                                  }
                                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition-colors ${
                                    selected
                                      ? 'bg-accent font-medium text-primary'
                                      : 'text-foreground hover:bg-[#f6f4ee]'
                                  }`}
                                >
                                  <span className="flex min-w-0 flex-1 items-center gap-2">
                                    <span
                                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${zone.swatchClass}`}
                                    />
                                    <span className="min-w-0 flex-1 truncate">
                                      <span className="font-semibold">{zone.shortName}</span>
                                      <span className="ml-1.5 text-[11px] text-muted-foreground">
                                        {zone.currencyLabel}
                                      </span>
                                    </span>
                                  </span>
                                  <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                                    <span>{zone.memberIso3s.length}</span>
                                    {selected && (
                                      <Check className="h-3.5 w-3.5 text-primary" />
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </>
                        )}

                        {filteredBlocs.length === 0 &&
                          filteredCurrencyZones.length === 0 && (
                            <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                              No blocs or currency zones match &ldquo;{zoneQuery}&rdquo;.
                            </div>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center overflow-hidden rounded-lg border border-border bg-white/95 shadow-xs backdrop-blur-sm">
                <button
                  type="button"
                  aria-label="Zoom in map"
                  onClick={() => issueZoom('in')}
                  className="flex h-9 w-9 items-center justify-center text-foreground transition-colors hover:bg-secondary sm:h-8 sm:w-8"
                  title="Zoom in"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out map"
                  onClick={() => issueZoom('out')}
                  className="flex h-9 w-9 items-center justify-center border-x border-border text-foreground transition-colors hover:bg-secondary sm:h-8 sm:w-8"
                  title="Zoom out"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Reset map view"
                  onClick={() => issueZoom('reset')}
                  className="flex h-9 w-9 items-center justify-center text-foreground transition-colors hover:bg-secondary sm:h-8 sm:w-8"
                  title="Reset view"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                data-testid="toggle-map-mode"
                onClick={() => setViewMode(show2D ? '3d' : '2d')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-white/95 px-2.5 py-1.5 text-xs font-medium text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-white sm:min-h-0 sm:px-3"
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

          {/* Active Zone Legend Strip — visible ONLY on Leaders & Banks when a group is selected */}
          {showZoneControls && activeZone && (
            <div
              data-testid="active-zone-banner"
              className="pointer-events-auto inline-flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1 self-start rounded-lg border border-border bg-white/96 px-3 py-1.5 text-[11px] text-foreground shadow-xs backdrop-blur-sm"
            >
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${activeZone.swatchClass}`}
              />
              <span className="font-semibold">{activeZone.name}</span>
              <span className="font-mono text-muted-foreground">
                {activeZone.memberIso3s.length} states &bull; Est. {activeZone.foundedYear} &bull;{' '}
                {activeZone.currencyLabel}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-[#9A3412]">
                <MapPin className="h-3 w-3 shrink-0" />
                HQ: {activeZone.headquarters}
              </span>
              <button
                type="button"
                data-testid="clear-zone-highlight"
                aria-label="Clear bloc or currency zone highlight"
                onClick={() => handleSelectZone(null)}
                className="ml-0.5 rounded p-0.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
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
                focusCountry={
                  selectedCountry ??
                  (activeZone ? null : mode === 'converter' ? fromCountry : null)
                }
                zoneMemberIso3s={activeZone?.memberIso3s ?? []}
                zoneFillColor={activeZone?.fillColor ?? null}
                zoneStrokeColor={activeZone?.strokeColor ?? null}
                zoneFocus={showZoneControls ? zoneFocus : null}
                zoneHq={zoneHq}
                countriesMeta={countriesMeta}
                zoomCommand={zoomCommand}
                onSelectIso3={setSelectedIso3}
              />
            </GlobeErrorBoundary>
          )}
        </div>
      </div>

      {/* Mode 1: Converter Action Bar (docks below map on mobile, overlays bottom on md+) */}
      {mode === 'converter' && selectedCountry && (
        <div
          data-testid="globe-country-action-bar"
          className="z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-white/96 px-3.5 py-2.5 shadow-md backdrop-blur-sm md:absolute md:right-3 md:bottom-3 md:left-3 md:rounded-lg"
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

      {/* Mode 2: Leaders & Banks HUD Card (docks cleanly below map on mobile, overlays bottom-right on md+) */}
      {mode === 'leaders' && (
        <div
          className={
            selectedCountry
              ? 'fixed inset-x-3 bottom-2 z-50 flex justify-center md:pointer-events-none md:absolute md:inset-x-auto md:right-3 md:bottom-3 md:left-auto md:z-20 md:justify-end'
              : 'z-20 flex items-end justify-between gap-3 md:pointer-events-none md:absolute md:right-3 md:bottom-3 md:left-auto'
          }
        >
          {selectedCountry ? (
            <GovernanceHudCard
              country={selectedCountry}
              onClose={() => setSelectedIso3(null)}
              onConvertCurrency={onConvertFromAtlas}
            />
          ) : (
            <div className="pointer-events-auto rounded-lg border border-border bg-white/95 px-3.5 py-2 text-xs text-foreground shadow-sm">
              Click any country, search above, or select a bloc / currency zone to highlight members, country names &amp; HQ.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
