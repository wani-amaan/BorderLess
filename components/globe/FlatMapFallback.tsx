'use client';

import { useMemo, useRef, useState } from 'react';
import type { CountryMetaItem, GeoFeature } from '@/lib/data/geoCurrency';

export interface ZoneHqMarker {
  label: string;
  lat: number;
  lng: number;
}

interface FlatMapFallbackProps {
  features: GeoFeature[];
  fromIso3: string | null;
  toIso3: string | null;
  selectedIso3: string | null;
  fromCountry: CountryMetaItem | null;
  toCountry: CountryMetaItem | null;
  zoneMemberIso3s?: string[];
  zoneFillColor?: string | null;
  zoneStrokeColor?: string | null;
  zoneHq?: ZoneHqMarker | null;
  countriesMeta?: CountryMetaItem[];
  zoom: number;
  center: { x: number; y: number };
  onCenterChange: (next: { x: number; y: number }) => void;
  onWheelZoom?: (factor: number) => void;
  onSelectIso3: (iso3: string) => void;
}

export const FLAT_MAP_W = 1000;
export const FLAT_MAP_H = 500;

function projectPoint(lng: number, lat: number): [number, number] {
  const x = ((lng + 180) / 360) * FLAT_MAP_W;
  const y = ((90 - lat) / 180) * FLAT_MAP_H;
  return [x, y];
}

function ringsToPath(rings: number[][][]): string {
  return rings
    .map((ring) => {
      if (ring.length === 0) return '';
      const commands = ring.map(([lng, lat], idx) => {
        const [x, y] = projectPoint(lng, lat);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
      });
      return `${commands.join(' ')} Z`;
    })
    .join(' ');
}

function featureToPath(feature: GeoFeature): string {
  if (feature.geometry.type === 'Polygon') {
    return ringsToPath(feature.geometry.coordinates as number[][][]);
  }
  const polys = feature.geometry.coordinates as number[][][][];
  return polys.map((poly) => ringsToPath(poly)).join(' ');
}

function computeFeatureCentroid2D(feature: GeoFeature): [number, number] | null {
  const outerRings: number[][][] =
    feature.geometry.type === 'Polygon'
      ? [(feature.geometry.coordinates as number[][][])[0] ?? []]
      : (feature.geometry.coordinates as number[][][][]).map((p) => p[0] ?? []);

  let bestRing: number[][] = [];
  let bestArea = -1;

  for (const ring of outerRings) {
    if (ring.length === 0) continue;
    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const [lng, lat] of ring) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    const spanLng = maxLng - minLng;
    const area = (spanLng > 180 ? 360 - spanLng : spanLng) * (maxLat - minLat);
    if (area > bestArea) {
      bestArea = area;
      bestRing = ring;
    }
  }

  if (bestRing.length === 0) return null;
  let sumX = 0;
  let sumY = 0;
  for (const [lng, lat] of bestRing) {
    const [x, y] = projectPoint(lng, lat);
    sumX += x;
    sumY += y;
  }
  return [sumX / bestRing.length, sumY / bestRing.length];
}

function zPriority(iso3: string): number {
  if (iso3 === 'IND') return 1;
  if (iso3 === 'NPL' || iso3 === 'BTN' || iso3 === 'BGD') return 2;
  return 0;
}

export function FlatMapFallback({
  features,
  fromIso3,
  toIso3,
  selectedIso3,
  fromCountry,
  toCountry,
  zoneMemberIso3s = [],
  zoneFillColor = null,
  zoneStrokeColor = null,
  zoneHq = null,
  countriesMeta = [],
  zoom,
  center,
  onCenterChange,
  onWheelZoom,
  onSelectIso3,
}: FlatMapFallbackProps) {
  const [hovered, setHovered] = useState<{ iso3: string; name: string } | null>(
    null
  );
  const draggingRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    origCx: number;
    origCy: number;
    moved: boolean;
    captured: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    origCx: FLAT_MAP_W / 2,
    origCy: FLAT_MAP_H / 2,
    moved: false,
    captured: false,
  });
  const svgRef = useRef<SVGSVGElement | null>(null);

  const zoneSet = useMemo(() => new Set(zoneMemberIso3s), [zoneMemberIso3s]);

  const projectedPaths = useMemo(() => {
    return features
      .map((f, idx) => ({
        iso3: f.properties.ISO_A3,
        name: f.properties.NAME,
        d: featureToPath(f),
        centroid: computeFeatureCentroid2D(f),
        idx,
      }))
      .sort((a, b) => zPriority(a.iso3) - zPriority(b.iso3));
  }, [features]);

  const zoneMemberLabels = useMemo(() => {
    if (zoneSet.size === 0) return [];
    const metaByIso = new Map<string, CountryMetaItem>();
    for (const item of countriesMeta) {
      metaByIso.set(item.iso3, item);
    }
    const featureByIso = new Map<
      string,
      { name: string; centroid: [number, number] | null }
    >();
    for (const p of projectedPaths) {
      if (!featureByIso.has(p.iso3)) {
        featureByIso.set(p.iso3, { name: p.name, centroid: p.centroid });
      }
    }

    const labels: Array<{ iso3: string; name: string; x: number; y: number }> = [];
    const seen = new Set<string>();
    for (const iso of zoneMemberIso3s) {
      if (seen.has(iso)) continue;
      seen.add(iso);
      const meta = metaByIso.get(iso);
      const feat = featureByIso.get(iso);
      const coords = meta
        ? projectPoint(meta.lng, meta.lat)
        : feat?.centroid ?? null;
      if (!coords) continue;
      labels.push({
        iso3: iso,
        name: meta?.name ?? feat?.name ?? iso,
        x: coords[0],
        y: coords[1],
      });
    }
    return labels;
  }, [zoneSet, countriesMeta, projectedPaths, zoneMemberIso3s]);

  const arcPath = useMemo(() => {
    if (!fromCountry || !toCountry || fromCountry.iso3 === toCountry.iso3) {
      return null;
    }
    const [x1, y1] = projectPoint(fromCountry.lng, fromCountry.lat);
    const [x2, y2] = projectPoint(toCountry.lng, toCountry.lat);
    const midX = (x1 + x2) / 2;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const lift = Math.min(120, Math.max(24, dist * 0.28));
    const ctrlY = Math.max(12, Math.min(y1, y2) - lift);
    return {
      d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${midX.toFixed(1)} ${ctrlY.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      x1,
      y1,
      x2,
      y2,
    };
  }, [fromCountry, toCountry]);

  const hqPoint = useMemo(() => {
    if (!zoneHq) return null;
    const [x, y] = projectPoint(zoneHq.lng, zoneHq.lat);
    return { x, y, label: zoneHq.label };
  }, [zoneHq]);

  const vbW = FLAT_MAP_W / zoom;
  const vbH = FLAT_MAP_H / zoom;
  const clampedCx = Math.max(vbW / 2, Math.min(FLAT_MAP_W - vbW / 2, center.x));
  const clampedCy = Math.max(vbH / 2, Math.min(FLAT_MAP_H - vbH / 2, center.y));
  const vbX = clampedCx - vbW / 2;
  const vbY = clampedCy - vbH / 2;

  const labelFontSize = Math.max(3.2, Math.min(8.5, 7.2 / Math.pow(zoom, 0.72)));
  const hqFontSize = Math.max(4.0, Math.min(10.0, 8.6 / Math.pow(zoom, 0.72)));
  const hqOuterRadius = Math.max(3.4, 7.2 / Math.pow(zoom, 0.72));
  const hqInnerRadius = Math.max(1.8, 3.6 / Math.pow(zoom, 0.72));
  const hqStrokeWidth = Math.max(0.45, 1.15 / Math.pow(zoom, 0.72));

  const endDrag = (el: HTMLDivElement) => {
    const { captured, pointerId } = draggingRef.current;
    if (captured && pointerId !== null) {
      try {
        el.releasePointerCapture(pointerId);
      } catch {
        // Ignore if pointer already released
      }
    }
    draggingRef.current.active = false;
    draggingRef.current.captured = false;
    draggingRef.current.pointerId = null;
  };

  return (
    <div
      data-testid="flat-map-fallback"
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#dbe6ef] select-none ${
        zoom > 1 ? 'touch-none' : 'touch-pan-y'
      }`}
      onWheel={(e) => {
        if (!onWheelZoom || !e.ctrlKey) return;
        e.preventDefault();
        onWheelZoom(e.deltaY < 0 ? 1.25 : 0.8);
      }}
      onPointerDown={(e) => {
        if (zoom <= 1) {
          draggingRef.current.moved = false;
          draggingRef.current.active = false;
          return;
        }
        draggingRef.current = {
          active: true,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          origCx: clampedCx,
          origCy: clampedCy,
          moved: false,
          captured: false,
        };
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current.active || !svgRef.current) return;
        const dxPx = e.clientX - draggingRef.current.startX;
        const dyPx = e.clientY - draggingRef.current.startY;
        if (Math.hypot(dxPx, dyPx) > 4) {
          draggingRef.current.moved = true;
          if (!draggingRef.current.captured) {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
              draggingRef.current.captured = true;
            } catch {
              // Ignore synthetic events
            }
          }
        }
        const rect = svgRef.current.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const scale = Math.min(rect.width / vbW, rect.height / vbH);
        if (scale <= 0) return;
        const dxSvg = dxPx / scale;
        const dySvg = dyPx / scale;
        onCenterChange({
          x: Math.max(
            vbW / 2,
            Math.min(FLAT_MAP_W - vbW / 2, draggingRef.current.origCx - dxSvg)
          ),
          y: Math.max(
            vbH / 2,
            Math.min(FLAT_MAP_H - vbH / 2, draggingRef.current.origCy - dySvg)
          ),
        });
      }}
      onPointerUp={(e) => endDrag(e.currentTarget)}
      onPointerCancel={(e) => endDrag(e.currentTarget)}
      onPointerLeave={(e) => {
        if (!draggingRef.current.captured) {
          endDrag(e.currentTarget);
        }
      }}
    >
      <svg
        ref={svgRef}
        viewBox={`${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}`}
        className={`h-full w-full ${zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
        role="img"
        aria-label="Interactive 2D world map"
        shapeRendering="geometricPrecision"
      >
        <defs>
          <linearGradient id="borderlessArc" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0F4C5C" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>

        <rect width={FLAT_MAP_W} height={FLAT_MAP_H} fill="#dbe6ef" />

        {[-60, -30, 0, 30, 60].map((lat) => {
          const [, y] = projectPoint(0, lat);
          return (
            <line
              key={`lat-${lat}`}
              x1={0}
              y1={y}
              x2={FLAT_MAP_W}
              y2={y}
              stroke="rgba(15, 76, 92, 0.1)"
              strokeWidth={0.75}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}

        <g>
          {projectedPaths.map((country) => {
            const isSelected = country.iso3 === selectedIso3;
            const isFrom = country.iso3 === fromIso3;
            const isTo = country.iso3 === toIso3;
            const isHover = hovered?.iso3 === country.iso3;
            const isZoneMember = zoneSet.has(country.iso3);

            let fill = '#FAF8F2';
            let stroke = '#5A6772';
            let strokeWidth = 0.7;

            if (isZoneMember && zoneFillColor) {
              fill = zoneFillColor;
              stroke = zoneStrokeColor ?? '#1E293B';
              strokeWidth = 0.85;
            }
            if (isHover) {
              fill = '#D0DDE7';
              stroke = '#1E293B';
              strokeWidth = 1.05;
            }
            if (isTo) {
              fill = '#15803D';
              stroke = '#0D4F25';
              strokeWidth = 1.0;
            }
            if (isFrom) {
              fill = '#0F4C5C';
              stroke = '#09303A';
              strokeWidth = 1.0;
            }
            if (isSelected) {
              fill = '#C26A1B';
              stroke = '#78350F';
              strokeWidth = 1.15;
            }

            return (
              <path
                key={`${country.iso3}-${country.idx}`}
                d={country.d}
                fill={fill}
                fillRule="evenodd"
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                data-testid={`map-country-${country.iso3}`}
                data-zone-member={isZoneMember ? 'true' : undefined}
                aria-label={country.name}
                className="cursor-pointer transition-colors duration-100"
                onMouseEnter={() =>
                  setHovered({ iso3: country.iso3, name: country.name })
                }
                onMouseLeave={() => setHovered(null)}
                onClick={() => {
                  if (draggingRef.current.moved) return;
                  onSelectIso3(country.iso3);
                }}
              />
            );
          })}
        </g>

        {arcPath && (
          <g pointerEvents="none">
            <path
              d={arcPath.d}
              fill="none"
              stroke="url(#borderlessArc)"
              strokeWidth={1.75}
              strokeDasharray="5 4"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx={arcPath.x1} cy={arcPath.y1} r={3.5} fill="#0F4C5C" />
            <circle cx={arcPath.x2} cy={arcPath.y2} r={3.5} fill="#15803D" />
          </g>
        )}

        {zoneMemberLabels.length > 0 && (
          <g data-testid="zone-member-labels" pointerEvents="none">
            {zoneMemberLabels.map((lbl) => (
              <text
                key={`zone-lbl-${lbl.iso3}`}
                x={lbl.x}
                y={lbl.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={labelFontSize}
                fontWeight={600}
                fill="#0F172A"
                stroke="rgba(255,255,255,0.92)"
                strokeWidth={labelFontSize * 0.34}
                strokeLinejoin="round"
                paintOrder="stroke"
                data-testid={`zone-label-${lbl.iso3}`}
              >
                {lbl.name}
              </text>
            ))}
          </g>
        )}

        {hqPoint && (
          <g data-testid="map-hq-marker" pointerEvents="none">
            <circle
              cx={hqPoint.x}
              cy={hqPoint.y}
              r={hqOuterRadius}
              fill="rgba(217, 119, 6, 0.24)"
              stroke="#D97706"
              strokeWidth={hqStrokeWidth}
            />
            <circle
              cx={hqPoint.x}
              cy={hqPoint.y}
              r={hqInnerRadius}
              fill="#D97706"
              stroke="#FFFFFF"
              strokeWidth={hqStrokeWidth}
            />
            <text
              x={hqPoint.x}
              y={hqPoint.y - hqOuterRadius - labelFontSize * 0.4}
              textAnchor="middle"
              dominantBaseline="auto"
              fontSize={hqFontSize}
              fontWeight={700}
              fill="#78350F"
              stroke="rgba(255,251,235,0.96)"
              strokeWidth={hqFontSize * 0.36}
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              {`\u2605 HQ: ${hqPoint.label}`}
            </text>
          </g>
        )}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-border bg-white/96 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm">
          {hovered.name}{' '}
          <span className="font-mono text-muted-foreground">({hovered.iso3})</span>
        </div>
      )}
    </div>
  );
}
