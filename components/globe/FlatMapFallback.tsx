'use client';

import { useMemo, useState } from 'react';
import type { CountryMetaItem, GeoFeature } from '@/lib/data/geoCurrency';

interface FlatMapFallbackProps {
  features: GeoFeature[];
  fromIso3: string | null;
  toIso3: string | null;
  selectedIso3: string | null;
  fromCountry: CountryMetaItem | null;
  toCountry: CountryMetaItem | null;
  onSelectIso3: (iso3: string) => void;
}

const SVG_W = 1000;
const SVG_H = 500;

function projectPoint(lng: number, lat: number): [number, number] {
  const x = ((lng + 180) / 360) * SVG_W;
  const y = ((90 - lat) / 180) * SVG_H;
  return [x, y];
}

function ringsToPath(rings: number[][][]): string {
  return rings
    .map((ring) => {
      if (ring.length === 0) return '';
      const commands = ring.map(([lng, lat], idx) => {
        const [x, y] = projectPoint(lng, lat);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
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

export function FlatMapFallback({
  features,
  fromIso3,
  toIso3,
  selectedIso3,
  fromCountry,
  toCountry,
  onSelectIso3,
}: FlatMapFallbackProps) {
  const [hovered, setHovered] = useState<{ iso3: string; name: string } | null>(
    null
  );

  const projectedPaths = useMemo(
    () =>
      features.map((f) => ({
        iso3: f.properties.ISO_A3,
        name: f.properties.NAME,
        d: featureToPath(f),
      })),
    [features]
  );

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

  return (
    <div
      data-testid="flat-map-fallback"
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-[#070f1d]"
    >
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="h-full w-full"
        role="img"
        aria-label="Interactive 2D world map"
      >
        <defs>
          <linearGradient id="borderlessArc" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>

        <rect width={SVG_W} height={SVG_H} fill="#070f1d" />

        {/* Subtle latitude/longitude grid */}
        {[-60, -30, 0, 30, 60].map((lat) => {
          const [, y] = projectPoint(0, lat);
          return (
            <line
              key={`lat-${lat}`}
              x1={0}
              y1={y}
              x2={SVG_W}
              y2={y}
              stroke="rgba(148,163,184,0.08)"
              strokeWidth={1}
            />
          );
        })}

        <g>
          {projectedPaths.map((country) => {
            const isSelected = country.iso3 === selectedIso3;
            const isFrom = country.iso3 === fromIso3;
            const isTo = country.iso3 === toIso3;
            const isHover = hovered?.iso3 === country.iso3;

            let fill = '#1e293b';
            if (isHover) fill = '#38bdf8';
            if (isTo) fill = '#10b981';
            if (isFrom) fill = '#06b6d4';
            if (isSelected) fill = '#f59e0b';

            return (
              <path
                key={country.iso3}
                d={country.d}
                fill={fill}
                fillOpacity={isSelected || isFrom || isTo ? 0.9 : 0.8}
                stroke="rgba(148, 163, 184, 0.35)"
                strokeWidth={0.7}
                data-testid={`map-country-${country.iso3}`}
                aria-label={country.name}
                className="cursor-pointer transition-colors duration-150"
                onMouseEnter={() =>
                  setHovered({ iso3: country.iso3, name: country.name })
                }
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectIso3(country.iso3)}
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
              strokeWidth={2.4}
              strokeDasharray="6 4"
            />
            <circle cx={arcPath.x1} cy={arcPath.y1} r={4.5} fill="#22d3ee" />
            <circle cx={arcPath.x2} cy={arcPath.y2} r={4.5} fill="#34d399" />
          </g>
        )}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute top-3 left-3 rounded-md border border-cyan-500/30 bg-slate-950/90 px-2.5 py-1 text-xs text-slate-100">
          {hovered.name} ({hovered.iso3})
        </div>
      )}
    </div>
  );
}
