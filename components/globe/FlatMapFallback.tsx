'use client';

import { useMemo, useRef, useState } from 'react';
import type { CountryMetaItem, GeoFeature } from '@/lib/data/geoCurrency';
import type { HqCoords } from '@/lib/data/officialSources';

interface FlatMapFallbackProps {
  features: GeoFeature[];
  countriesMeta?: CountryMetaItem[];
  fromIso3: string | null;
  toIso3: string | null;
  selectedIso3: string | null;
  fromCountry: CountryMetaItem | null;
  toCountry: CountryMetaItem | null;
  zoneMemberIso3s?: string[];
  zoneFillColor?: string | null;
  zoneStrokeColor?: string | null;
  zoneHq?: HqCoords | null;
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

function getFeatureCenterLatLng(feature: GeoFeature): { lat: number; lng: number } | null {
  const props = feature.properties as GeoFeature['properties'] & {
    LABEL_X?: number | null;
    LABEL_Y?: number | null;
  };
  if (
    typeof props.LABEL_Y === 'number' &&
    Number.isFinite(props.LABEL_Y) &&
    typeof props.LABEL_X === 'number' &&
    Number.isFinite(props.LABEL_X)
  ) {
    return { lat: props.LABEL_Y, lng: props.LABEL_X };
  }

  let ring: number[][] | undefined;
  if (feature.geometry.type === 'Polygon') {
    ring = (feature.geometry.coordinates as number[][][])[0];
  } else {
    const polys = feature.geometry.coordinates as number[][][][];
    ring = polys[0]?.[0];
  }
  if (!ring || ring.length === 0) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [lng, lat] of ring) {
    if (lng < minX) minX = lng;
    if (lng > maxX) maxX = lng;
    if (lat < minY) minY = lat;
    if (lat > maxY) maxY = lat;
  }
  if (!Number.isFinite(minX)) return null;
  return { lat: (minY + maxY) / 2, lng: (minX + maxX) / 2 };
}

function zPriority(iso3: string): number {
  if (iso3 === 'IND') return 1;
  if (iso3 === 'NPL' || iso3 === 'BTN' || iso3 === 'BGD') return 2;
  return 0;
}

export function FlatMapFallback({
  features,
  countriesMeta = [],
  fromIso3,
  toIso3,
  selectedIso3,
  fromCountry,
  toCountry,
  zoneMemberIso3s = [],
  zoneFillColor = null,
  zoneStrokeColor = null,
  zoneHq = null,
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
        idx,
      }))
      .sort((a, b) => zPriority(a.iso3) - zPriority(b.iso3));
  }, [features]);

  const invScale = 1 / Math.pow(Math.max(1, zoom), 0.72);

  const zoneLabels = useMemo(() => {
    if (zoneMemberIso3s.length === 0) return [];

    const metaMap = new Map<string, CountryMetaItem>();
    for (const c of countriesMeta) {
      metaMap.set(c.iso3, c);
    }
    const featureMap = new Map<string, GeoFeature>();
    for (const f of features) {
      featureMap.set(f.properties.ISO_A3, f);
    }

    const raw: Array<{
      iso3: string;
      name: string;
      x: number;
      y: number;
      dotX: number;
      dotY: number;
    }> = [];

    for (const iso3 of zoneMemberIso3s) {
      const meta = metaMap.get(iso3);
      const feat = featureMap.get(iso3);
      const featCenter = feat ? getFeatureCenterLatLng(feat) : null;
      const lat = featCenter?.lat ?? meta?.lat;
      const lng = featCenter?.lng ?? meta?.lng;
      const name = meta?.name ?? feat?.properties.NAME ?? iso3;
      if (typeof lat !== 'number' || typeof lng !== 'number') continue;

      const [px, py] = projectPoint(lng, lat);
      raw.push({
        iso3,
        name,
        x: Math.max(24, Math.min(FLAT_MAP_W - 24, px)),
        y: Math.max(12, Math.min(FLAT_MAP_H - 10, py)),
        dotX: px,
        dotY: py,
      });
    }

    raw.sort((a, b) => a.y - b.y || a.x - b.x);

    const minYGap = 7.4 * invScale;
    const minXGap = 24 * invScale;
    const placed: typeof raw = [];

    for (const item of raw) {
      let yCandidate = item.y - 3.2 * invScale;
      let tries = 0;
      while (tries < 6) {
        const collision = placed.some(
          (p) =>
            Math.abs(p.x - item.x) < minXGap &&
            Math.abs(p.y - yCandidate) < minYGap
        );
        if (!collision) break;
        const step = Math.ceil((tries + 1) / 2) * minYGap;
        yCandidate =
          item.y - 3.2 * invScale + (tries % 2 === 0 ? step : -step);
        yCandidate = Math.max(8, Math.min(FLAT_MAP_H - 6, yCandidate));
        tries++;
      }
      placed.push({ ...item, y: yCandidate });
    }

    return placed;
  }, [zoneMemberIso3s, countriesMeta, features, invScale]);

  const hqPoint = useMemo(() => {
    if (!zoneHq) return null;
    const [x, y] = projectPoint(zoneHq.lng, zoneHq.lat);
    return {
      x,
      y,
      city: zoneHq.city,
      label: `HQ: ${zoneHq.city}`,
    };
  }, [zoneHq]);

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

  const vbW = FLAT_MAP_W / zoom;
  const vbH = FLAT_MAP_H / zoom;
  const clampedCx = Math.max(vbW / 2, Math.min(FLAT_MAP_W - vbW / 2, center.x));
  const clampedCy = Math.max(vbH / 2, Math.min(FLAT_MAP_H - vbH / 2, center.y));
  const vbX = clampedCx - vbW / 2;
  const vbY = clampedCy - vbH / 2;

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

        {/* Member Country Names overlaid on highlighted bloc / currency zone */}
        {zoneLabels.length > 0 && (
          <g data-testid="map-zone-country-labels">
            {zoneLabels.map((m) => {
              const isSelected = m.iso3 === selectedIso3;
              return (
                <g
                  key={`label-${m.iso3}`}
                  data-testid={`map-zone-label-${m.iso3}`}
                  className="cursor-pointer"
                  onClick={() => {
                    if (draggingRef.current.moved) return;
                    onSelectIso3(m.iso3);
                  }}
                >
                  <circle
                    cx={m.dotX}
                    cy={m.dotY}
                    r={1.45 * invScale}
                    fill={isSelected ? '#7C2D12' : '#0F172A'}
                    stroke="#FFFFFF"
                    strokeWidth={0.55 * invScale}
                  />
                  <text
                    x={m.x}
                    y={m.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={6.8 * invScale}
                    fontWeight={isSelected ? 700 : 600}
                    fill={isSelected ? '#7C2D12' : '#0F172A'}
                    stroke="#FFFFFF"
                    strokeWidth={2.3 * invScale}
                    strokeLinejoin="round"
                    paintOrder="stroke"
                  >
                    {m.name}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* Organization Headquarters Pin & Callout */}
        {hqPoint && (
          <g data-testid="map-hq-marker" pointerEvents="none">
            <circle
              cx={hqPoint.x}
              cy={hqPoint.y}
              r={7.5 * invScale}
              fill="rgba(217, 119, 6, 0.22)"
              stroke="#B45309"
              strokeWidth={1.1 * invScale}
            />
            <polygon
              points={`${hqPoint.x},${hqPoint.y - 3.8 * invScale} ${hqPoint.x + 3.8 * invScale},${hqPoint.y} ${hqPoint.x},${hqPoint.y + 3.8 * invScale} ${hqPoint.x - 3.8 * invScale},${hqPoint.y}`}
              fill="#D97706"
              stroke="#78350F"
              strokeWidth={0.95 * invScale}
            />
            <circle
              cx={hqPoint.x}
              cy={hqPoint.y}
              r={1.25 * invScale}
              fill="#FFFFFF"
            />
            <rect
              x={hqPoint.x - (hqPoint.label.length * 2.15 + 6) * invScale}
              y={hqPoint.y - 16.5 * invScale}
              width={(hqPoint.label.length * 4.3 + 12) * invScale}
              height={10.5 * invScale}
              rx={2.5 * invScale}
              fill="#1E293B"
              stroke="#F59E0B"
              strokeWidth={0.7 * invScale}
            />
            <text
              x={hqPoint.x}
              y={hqPoint.y - 11.2 * invScale}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={6.2 * invScale}
              fontWeight={700}
              fill="#FFFFFF"
            >
              {`\u2605 ${hqPoint.label}`}
            </text>
          </g>
        )}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute top-20 left-3 rounded-md border border-border bg-white/96 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm">
          {hovered.name}{' '}
          <span className="font-mono text-muted-foreground">({hovered.iso3})</span>
        </div>
      )}
    </div>
  );
}
