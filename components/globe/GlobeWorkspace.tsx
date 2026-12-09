'use client';

import {
  Check,
  ChevronDown,
  ExternalLink,
  Globe2,
  Info,
  Layers,
  Map as MapIcon,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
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
  const activeZoneId =
    highlightedZoneId !== undefined ? highlightedZoneId : internalZoneId;
  const setActiveZoneId = (nextId: string | null) => {
    if (onHighlightedZoneChange) {
      onHighlightedZoneChange(nextId);
    } else {
      setInternalZoneId(nextId);
    }
  };

  const activeZone = useMemo(
    () => getMapOverlayZone(activeZoneId) ?? null,
    [activeZoneId]
  );

  // Strict separation: Blocs & Zones only apply in Leaders & Banks mode
  const effectiveZone = mode === 'leaders' ? activeZone : null;

  const [viewMode, setViewMode] = useState<'auto' | '3d' | '2d'>('auto');
  const [selectedIso3, setSelectedIso3] = useState<string | null>(null);
  const [leaderSearch, setLeaderSearch] = useState('');
  const [zoneMenuOpen, setZoneMenuOpen] = useState(false);
  const [zoneQuery, setZoneQuery] = useState('');
  const [zoneCategory, setZoneCategory] = useState<'all' | 'bloc' | 'currency_zone'>('all');
  const [membersOpen, setMembersOpen] = useState(false);
  const [hqFocusSeq, setHqFocusSeq] = useState(0);
  const [zoomCommand, setZoomCommand] = useState<MapZoomCommand | null>(null);
  const [zoom2D, setZoom2D] = useState<number>(() => {
    const initialZone =
      mode === 'leaders' ? getMapOverlayZone(highlightedZoneId ?? null) : null;
    return initialZone ? initialZone.zoom2D : 1;
  });
  const [center2D, setCenter2D] = useState<{ x: number; y: number }>(() => {
    const initialZone =
      mode === 'leaders' ? getMapOverlayZone(highlightedZoneId ?? null) : null;
    return initialZone
      ? projectFlat(initialZone.focusLng, initialZone.focusLat)
      : DEFAULT_2D_CENTER;
  });
  const [hasPanned2D, setHasPanned2D] = useState<boolean>(() => {
    const initialZone =
      mode === 'leaders' ? getMapOverlayZone(highlightedZoneId ?? null) : null;
    return Boolean(initialZone && initialZone.zoom2D > 1);
  });

  const zoneDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!zoneMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (
        zoneDropdownRef.current &&
        !zoneDropdownRef.current.contains(e.target as Node)
      ) {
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

  const filteredZones = useMemo(() => {
    const q = zoneQuery.trim().toLowerCase();
    return MAP_OVERLAY_ZONES.filter((z) => {
      if (zoneCategory !== 'all' && z.category !== zoneCategory) return false;
      if (!q) return true;
      return (
        z.shortName.toLowerCase().includes(q) ||
        z.name.toLowerCase().includes(q) ||
        z.headquarters.toLowerCase().includes(q) ||
        z.currencyLabel.toLowerCase().includes(q) ||
        z.mandateFocus.toLowerCase().includes(q)
      );
    });
  }, [zoneQuery, zoneCategory]);

  const filteredBlocs = filteredZones.filter((z) => z.category === 'bloc');
  const filteredCurrencyZones = filteredZones.filter(
    (z) => z.category === 'currency_zone'
  );

  const totalBlocCount = MAP_OVERLAY_ZONES.filter((z) => z.category === 'bloc').length;
  const totalCurrCount = MAP_OVERLAY_ZONES.filter((z) => z.category === 'currency_zone').length;

  const effectiveMembersList = useMemo(() => {
    if (!effectiveZone) return [];
    const metaMap = new Map<string, CountryMetaItem>();
    for (const c of countriesMeta) {
      metaMap.set(c.iso3, c);
    }
    return effectiveZone.memberIso3s
      .map((iso3) => {
        const meta = metaMap.get(iso3);
        return {
          iso3,
          name: meta?.name ?? iso3,
          lat: meta?.lat ?? null,
          lng: meta?.lng ?? null,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [effectiveZone, countriesMeta]);

  const features = geo?.features ?? [];

  const zoneFocus = useMemo(() => {
    if (!effectiveZone) return null;
    if (hqFocusSeq > 0 && effectiveZone.hqCoords) {
      return {
        id: `${effectiveZone.id}:hq:${hqFocusSeq}`,
        lat: effectiveZone.hqCoords.lat,
        lng: effectiveZone.hqCoords.lng,
        altitude: 1.35,
      };
    }
    return {
      id: effectiveZone.id,
      lat: effectiveZone.focusLat,
      lng: effectiveZone.focusLng,
      altitude: effectiveZone.focusAltitude,
    };
  }, [effectiveZone, hqFocusSeq]);

  const handleSelectZone = (nextId: string | null) => {
    setZoneMenuOpen(false);
    setMembersOpen(false);
    setHqFocusSeq(0);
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

  const handleFocusHq = () => {
    if (!effectiveZone?.hqCoords) return;
    setSelectedIso3(null);
    if (show2D) {
      setZoom2D((z) => Math.max(z, 2.4));
      setCenter2D(
        projectFlat(effectiveZone.hqCoords.lng, effectiveZone.hqCoords.lat)
      );
      setHasPanned2D(true);
    } else {
      setHqFocusSeq((n) => n + 1);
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
        (effectiveZone
          ? { lat: effectiveZone.focusLat, lng: effectiveZone.focusLng }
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
      countriesMeta={countriesMeta}
      fromIso3={mode === 'converter' ? fromCountry?.iso3 ?? null : null}
      toIso3={mode === 'converter' ? toCountry?.iso3 ?? null : null}
      selectedIso3={selectedIso3}
      fromCountry={mode === 'converter' ? fromCountry : null}
      toCountry={mode === 'converter' ? toCountry : null}
      zoneMemberIso3s={effectiveZone?.memberIso3s ?? []}
      zoneFillColor={effectiveZone?.fillColor ?? null}
      zoneStrokeColor={effectiveZone?.strokeColor ?? null}
      zoneHq={effectiveZone?.hqCoords ?? null}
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
    <div className="relative flex w-full flex-col gap-3 md:block">
      <div
        className={`surface-elevated relative flex w-full flex-col overflow-hidden rounded-xl border border-border bg-[radial-gradient(circle_at_center,#eef4f8_0%,#d7e4ee_100%)] ${
          mode === 'leaders'
            ? 'h-[340px] min-h-[260px] max-h-[68dvh] sm:h-[460px] md:h-[560px] md:max-h-none lg:h-[620px]'
            : 'h-[290px] min-h-[240px] max-h-[60dvh] sm:h-[420px] md:h-[460px] md:max-h-none lg:h-[540px]'
        }`}
      >
        {/* Top overlay bar */}
        <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {mode === 'converter' ? (
              <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-border bg-white/95 px-2.5 py-1.5 text-xs text-foreground shadow-xs backdrop-blur-sm">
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
              <div className="pointer-events-auto relative w-full sm:w-72 md:w-80">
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
                  <ul className="absolute right-0 left-0 z-30 mt-1 overflow-hidden rounded-lg border border-border bg-white p-1 shadow-lg">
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
              {/* Blocs & Currency Zones Selector — Leaders & Banks ONLY */}
              {mode === 'leaders' && (
                <div ref={zoneDropdownRef} className="relative select-none">
                  <button
                    type="button"
                    data-testid="zone-selector-trigger"
                    aria-expanded={zoneMenuOpen}
                    onClick={() => {
                      setZoneQuery('');
                      setZoneMenuOpen((open) => !open);
                    }}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-xs backdrop-blur-sm transition-colors sm:min-h-0 ${
                      effectiveZone
                        ? 'border-primary bg-primary text-white hover:bg-primary/95'
                        : 'border-border bg-white/95 text-foreground hover:bg-white'
                    }`}
                    title="Filter & highlight Regional Blocs or Currency Zones"
                  >
                    <Layers className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {effectiveZone
                        ? `${effectiveZone.shortName} (${effectiveZone.memberIso3s.length})`
                        : 'Blocs & Zones'}
                    </span>
                    <ChevronDown
                      className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                        zoneMenuOpen ? 'rotate-180 opacity-100' : 'opacity-80'
                      }`}
                    />
                  </button>

                  {zoneMenuOpen && (
                    <div
                      data-testid="zone-selector-menu"
                      className="absolute right-0 z-40 mt-1.5 flex w-[min(92vw,24rem)] flex-col overflow-hidden rounded-xl border border-border bg-white text-xs text-foreground shadow-2xl select-none"
                    >
                      {/* Pinned search + filter header */}
                      <div className="border-b border-border bg-[#faf9f6] p-2.5">
                        <div className="flex items-center gap-2 rounded-lg border border-input bg-white px-2.5 py-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <input
                            type="text"
                            data-testid="zone-search-input"
                            value={zoneQuery}
                            onChange={(e) => setZoneQuery(e.target.value)}
                            placeholder="Search bloc, currency zone, HQ..."
                            aria-label="Search regional blocs and currency zones"
                            className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                          />
                          {zoneQuery && (
                            <button
                              type="button"
                              aria-label="Clear bloc filter"
                              onClick={() => setZoneQuery('')}
                              className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            {(
                              [
                                { id: 'all', label: `All (${totalBlocCount + totalCurrCount})` },
                                { id: 'bloc', label: `Blocs (${totalBlocCount})` },
                                { id: 'currency_zone', label: `Currency (${totalCurrCount})` },
                              ] as const
                            ).map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setZoneCategory(cat.id)}
                                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                                  zoneCategory === cat.id
                                    ? 'bg-primary text-white'
                                    : 'bg-white text-muted-foreground ring-1 ring-border/70 hover:text-foreground'
                                }`}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>

                          {effectiveZone && (
                            <button
                              type="button"
                              data-testid="zone-option-clear"
                              onClick={() => handleSelectZone(null)}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-destructive transition-colors hover:bg-rose-50"
                            >
                              <X className="h-3 w-3" />
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Scrollable clean grouped list */}
                      <div className="max-h-[min(22rem,55dvh)] overflow-y-auto overscroll-contain p-1.5">
                        {filteredBlocs.length === 0 && filteredCurrencyZones.length === 0 ? (
                          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                            No regional blocs or currency zones matched &ldquo;{zoneQuery}&rdquo;.
                          </div>
                        ) : (
                          <>
                            {filteredBlocs.length > 0 && (
                              <div>
                                <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                  Regional Blocs
                                </div>
                                <div className="space-y-0.5">
                                  {filteredBlocs.map((zone) => {
                                    const selected = effectiveZone?.id === zone.id;
                                    return (
                                      <button
                                        key={zone.id}
                                        type="button"
                                        data-testid={`zone-option-${zone.id}`}
                                        onClick={() =>
                                          handleSelectZone(selected ? null : zone.id)
                                        }
                                        className={`flex w-full items-start justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                                          selected
                                            ? 'bg-[#e6eef1] text-primary'
                                            : 'text-foreground hover:bg-[#f6f4ee]'
                                        }`}
                                      >
                                        <span
                                          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${zone.swatchClass}`}
                                        />
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="truncate font-medium">
                                              <span className="font-semibold">
                                                {zone.shortName}
                                              </span>
                                              <span className="text-muted-foreground">
                                                {' '}
                                                &middot; {zone.name}
                                              </span>
                                            </span>
                                            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                                              {zone.memberIso3s.length} states
                                            </span>
                                          </div>
                                          <div className="mt-0.5 truncate text-[10px] text-muted-foreground">
                                            {zone.hqCoords
                                              ? `HQ: ${zone.hqCoords.city}`
                                              : zone.headquarters}{' '}
                                            &bull; Est. {zone.foundedYear} &bull;{' '}
                                            {zone.currencyLabel}
                                          </div>
                                        </div>
                                        {selected && (
                                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {filteredCurrencyZones.length > 0 && (
                              <div className={filteredBlocs.length > 0 ? 'mt-2 border-t border-border/80 pt-1.5' : ''}>
                                <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                  Currency &amp; Monetary Zones
                                </div>
                                <div className="space-y-0.5">
                                  {filteredCurrencyZones.map((zone) => {
                                    const selected = effectiveZone?.id === zone.id;
                                    return (
                                      <button
                                        key={zone.id}
                                        type="button"
                                        data-testid={`zone-option-${zone.id}`}
                                        onClick={() =>
                                          handleSelectZone(selected ? null : zone.id)
                                        }
                                        className={`flex w-full items-start justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                                          selected
                                            ? 'bg-[#e6eef1] text-primary'
                                            : 'text-foreground hover:bg-[#f6f4ee]'
                                        }`}
                                      >
                                        <span
                                          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${zone.swatchClass}`}
                                        />
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="truncate font-medium">
                                              <span className="font-semibold">
                                                {zone.shortName}
                                              </span>
                                              <span className="text-muted-foreground">
                                                {' '}
                                                &middot; {zone.name}
                                              </span>
                                            </span>
                                            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                                              {zone.memberIso3s.length} states
                                            </span>
                                          </div>
                                          <div className="mt-0.5 truncate text-[10px] text-muted-foreground">
                                            {zone.hqCoords
                                              ? `HQ: ${zone.hqCoords.city}`
                                              : zone.headquarters}{' '}
                                            &bull; Est. {zone.foundedYear} &bull;{' '}
                                            {zone.currencyLabel}
                                          </div>
                                        </div>
                                        {selected && (
                                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </>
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

          {/* Active Bloc / Zone Info Banner + HQ Focus + Member Country Chips (Leaders & Banks ONLY) */}
          {effectiveZone && (
            <div
              data-testid="active-zone-banner"
              className="pointer-events-auto flex max-w-2xl flex-col gap-1.5 self-start rounded-xl border border-border bg-white/96 px-3 py-2 text-[11px] text-foreground shadow-md backdrop-blur-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${effectiveZone.swatchClass}`}
                  />
                  <span className="font-semibold text-foreground">
                    {effectiveZone.name}
                  </span>
                  <span className="rounded bg-[#f6f4ee] px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary">
                    Est. {effectiveZone.foundedYear}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {effectiveZone.memberIso3s.length} states
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="toggle-zone-members"
                    onClick={() => setMembersOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      membersOpen
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-[#f8f6f1] text-foreground hover:border-primary/40 hover:bg-white'
                    }`}
                  >
                    <Users className="h-3 w-3" />
                    <span>Members ({effectiveMembersList.length})</span>
                  </button>
                  <button
                    type="button"
                    data-testid="clear-zone-highlight"
                    aria-label="Clear bloc or currency zone highlight"
                    onClick={() => handleSelectZone(null)}
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-muted-foreground">
                {effectiveZone.hqCoords ? (
                  <button
                    type="button"
                    data-testid="active-zone-hq-badge"
                    onClick={handleFocusHq}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-50 px-1.5 py-0.5 font-medium text-amber-900 transition-colors hover:bg-amber-100"
                    title="Focus map on organization headquarters"
                  >
                    <MapPin className="h-2.5 w-2.5 text-amber-700" />
                    <span>
                      {'\u2605'} {effectiveZone.hqCoords.label}
                    </span>
                  </button>
                ) : (
                  <span>HQ: {effectiveZone.headquarters}</span>
                )}
                <span>&bull;</span>
                <span>{effectiveZone.mandateFocus}</span>
                <span>&bull;</span>
                <span className="font-mono text-foreground/80">
                  {effectiveZone.currencyLabel}
                </span>
                {effectiveZone.officialUrl && (
                  <>
                    <span>&bull;</span>
                    <a
                      href={effectiveZone.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                    >
                      Portal
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </>
                )}
              </div>

              {membersOpen && (
                <div
                  data-testid="active-zone-members-panel"
                  className="mt-1 flex max-h-28 flex-wrap gap-1 overflow-y-auto border-t border-border/80 pt-1.5"
                >
                  {effectiveMembersList.map((m) => (
                    <button
                      key={m.iso3}
                      type="button"
                      onClick={() => {
                        setSelectedIso3(m.iso3);
                        if (show2D && m.lat !== null && m.lng !== null) {
                          setCenter2D(projectFlat(m.lng, m.lat));
                          setHasPanned2D(true);
                        }
                      }}
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                        selectedIso3 === m.iso3
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-[#f8f6f1] text-foreground hover:border-primary/40 hover:bg-white'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              )}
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
                countriesMeta={countriesMeta}
                fromIso3={mode === 'converter' ? fromCountry?.iso3 ?? null : null}
                toIso3={mode === 'converter' ? toCountry?.iso3 ?? null : null}
                selectedIso3={selectedIso3}
                fromCountry={mode === 'converter' ? fromCountry : null}
                toCountry={mode === 'converter' ? toCountry : null}
                focusCountry={
                  selectedCountry ??
                  (effectiveZone
                    ? null
                    : mode === 'converter'
                    ? fromCountry
                    : null)
                }
                zoneMemberIso3s={effectiveZone?.memberIso3s ?? []}
                zoneFillColor={effectiveZone?.fillColor ?? null}
                zoneStrokeColor={effectiveZone?.strokeColor ?? null}
                zoneHq={effectiveZone?.hqCoords ?? null}
                zoneFocus={zoneFocus}
                zoomCommand={zoomCommand}
                onSelectIso3={setSelectedIso3}
              />
            </GlobeErrorBoundary>
          )}
        </div>
      </div>

      {/* Mode 1: Converter Action Bar */}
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
              className="h-8 px-2.5 text-xs sm:h-7"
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
              className="h-8 px-2.5 text-xs sm:h-7"
            >
              Set as To
            </Button>
            <Button
              size="sm"
              variant="default"
              onClick={() => onOpenCountryInfo(selectedCountry.iso3)}
              className="h-8 gap-1 px-2.5 text-xs sm:h-7"
            >
              <Info className="h-3.5 w-3.5" />
              View Country Info
            </Button>
            <button
              type="button"
              aria-label="Close selected country bar"
              onClick={() => setSelectedIso3(null)}
              className="ml-1 rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground sm:p-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Leaders & Banks HUD Card */}
      {mode === 'leaders' && (
        <div className="z-20 flex items-end justify-between gap-3 md:pointer-events-none md:absolute md:right-3 md:bottom-3 md:left-auto">
          {selectedCountry ? (
            <GovernanceHudCard
              country={selectedCountry}
              onClose={() => setSelectedIso3(null)}
              onConvertCurrency={onConvertFromAtlas}
            />
          ) : (
            <div className="pointer-events-auto rounded-lg border border-border bg-white/95 px-3.5 py-2 text-xs text-foreground shadow-sm">
              Click any country or select a group above to explore member nations,
              organization headquarters, leaders, and central banks.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
