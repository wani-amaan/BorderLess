'use client';

import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactNumber, formatPopulation } from '@/lib/data/geoCurrency';
import { useCountryProfile } from '@/lib/hooks/useBorderlessApi';

interface CountryDrawerProps {
  iso3: string | null;
  onClose: () => void;
}

type MetricKey = 'inflation_pct' | 'gdp_usd' | 'gdp_per_capita_usd' | 'population';

const METRIC_LABELS: Record<MetricKey, string> = {
  inflation_pct: 'Inflation (%)',
  gdp_usd: 'GDP (USD)',
  gdp_per_capita_usd: 'GDP / Capita',
  population: 'Population',
};

function DrawerChartTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { year: number; value: number | null } }>;
  metric: MetricKey;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  let formatted = 'N/A';
  if (point.value !== null) {
    if (metric === 'inflation_pct') formatted = `${point.value.toFixed(2)}%`;
    else if (metric === 'population') formatted = formatPopulation(point.value);
    else formatted = formatCompactNumber(point.value);
  }

  return (
    <div className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs shadow-md">
      <div className="text-[11px] text-muted-foreground">{point.year}</div>
      <div className="font-mono font-semibold text-primary tabular-nums">
        {formatted}
      </div>
    </div>
  );
}

export function CountryDrawer({ iso3, onClose }: CountryDrawerProps) {
  const { data, isLoading, isError } = useCountryProfile(iso3);
  const [metric, setMetric] = useState<MetricKey>('inflation_pct');

  useEffect(() => {
    if (!iso3) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [iso3, onClose]);

  if (!iso3) return null;

  const series = data?.series_10y[metric] ?? [];

  return (
    <div
      data-testid="country-info-drawer"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-border bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            {data?.flag_svg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.flag_svg}
                alt={`${data.name} flag`}
                className="h-9 w-13 rounded border border-border object-cover shadow-2xs"
              />
            )}
            <div>
              <h2 className="font-display text-xl font-medium text-foreground">
                {data?.name ?? iso3}
              </h2>
              <p className="text-xs text-muted-foreground">
                {data?.official_name ?? 'Loading country profile...'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close country drawer"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div key={idx} className="h-16 animate-pulse rounded-xl bg-[#f6f4ee]" />
              ))}
            </div>
            <div className="h-56 animate-pulse rounded-xl bg-[#f6f4ee]" />
          </div>
        ) : isError || !data ? (
          <div className="mt-6 rounded-xl border border-amber-600/25 bg-amber-50 p-4 text-center text-sm text-amber-800">
            Unable to load profile for {iso3}.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-border/80 bg-[#f8f6f1] p-3">
                <div className="text-[11px] text-muted-foreground">Capital</div>
                <div className="mt-0.5 font-medium text-foreground">
                  {data.capital}
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-[#f8f6f1] p-3">
                <div className="text-[11px] text-muted-foreground">Currency</div>
                <div className="mt-0.5 font-mono font-semibold text-primary">
                  {data.currency_code
                    ? `${data.currency_code} (${data.currency_name ?? ''})`
                    : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-[#f8f6f1] p-3">
                <div className="text-[11px] text-muted-foreground">
                  GDP ({data.indicators.gdp_usd.year ?? 'N/A'})
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                  {formatCompactNumber(data.indicators.gdp_usd.value)}
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-[#f8f6f1] p-3">
                <div className="text-[11px] text-muted-foreground">
                  GDP / Capita ({data.indicators.gdp_per_capita_usd.year ?? 'N/A'})
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                  {formatCompactNumber(data.indicators.gdp_per_capita_usd.value)}
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-[#f8f6f1] p-3">
                <div className="text-[11px] text-muted-foreground">
                  Inflation ({data.indicators.inflation_pct.year ?? 'N/A'})
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-[#B45309] tabular-nums">
                  {data.indicators.inflation_pct.value !== null
                    ? `${data.indicators.inflation_pct.value.toFixed(2)}%`
                    : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl border border-border/80 bg-[#f8f6f1] p-3">
                <div className="text-[11px] text-muted-foreground">
                  Population ({data.indicators.population.year ?? 'N/A'})
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                  {formatPopulation(data.indicators.population.value)}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border/80 bg-[#f8f6f1] p-3.5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
                  10-Year World Bank Trend
                </h3>
                <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-white p-0.5">
                  {(Object.keys(METRIC_LABELS) as MetricKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMetric(key)}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                        metric === key
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {METRIC_LABELS[key]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-48 w-full rounded-lg border border-border/70 bg-white p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={series}
                    margin={{ top: 6, right: 6, left: -8, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(17,24,39,0.08)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="year"
                      tick={{ fill: '#5c6470', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#5c6470', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      width={52}
                      tickFormatter={(v: number) =>
                        metric === 'inflation_pct'
                          ? `${v}%`
                          : v >= 1e12
                          ? `${(v / 1e12).toFixed(1)}T`
                          : v >= 1e9
                          ? `${(v / 1e9).toFixed(0)}B`
                          : v >= 1e6
                          ? `${(v / 1e6).toFixed(0)}M`
                          : String(v)
                      }
                    />
                    <Tooltip content={<DrawerChartTooltip metric={metric} />} />
                    <Bar
                      dataKey="value"
                      fill="#0F4C5C"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                <span>
                  {data.region} &bull; {data.subregion}
                </span>
                <span>
                  {data.provenance.source} &bull; {data.provenance.freshness_status}
                </span>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
