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
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#dbe6ef]"
    >
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="h-full w-full"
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

        <rect width={SVG_W} height={SVG_H} fill="#dbe6ef" />

        {[-60, -30, 0, 30, 60].map((lat) => {
          const [, y] = projectPoint(0, lat);
          return (
            <line
              key={`lat-${lat}`}
              x1={0}
              y1={y}
              x2={SVG_W}
              y2={y}
              stroke="rgba(15, 76, 92, 0.1)"
              strokeWidth={0.75}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}

        <g>
          {projectedPaths.map((country, idx) => {
            const isSelected = country.iso3 === selectedIso3;
            const isFrom = country.iso3 === fromIso3;
            const isTo = country.iso3 === toIso3;
            const isHover = hovered?.iso3 === country.iso3;

            let fill = '#ECE8DF';
            let stroke = '#5A6772';
            let strokeWidth = 0.7;

            if (isHover) {
              fill = '#C8D6E0';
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
              fill = '#B45309';
              stroke = '#78350F';
              strokeWidth = 1.15;
            }

            return (
              <path
                key={`${country.iso3}-${idx}`}
                d={country.d}
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                data-testid={`map-country-${country.iso3}`}
                aria-label={country.name}
                className="cursor-pointer transition-colors duration-100"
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
              strokeWidth={1.75}
              strokeDasharray="5 4"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx={arcPath.x1} cy={arcPath.y1} r={3.5} fill="#0F4C5C" />
            <circle cx={arcPath.x2} cy={arcPath.y2} r={3.5} fill="#15803D" />
          </g>
        )}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute top-14 left-3 rounded-md border border-border bg-white/96 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm">
          {hovered.name}{' '}
          <span className="font-mono text-muted-foreground">({hovered.iso3})</span>
        </div>
      )}
    </div>
  );
}
