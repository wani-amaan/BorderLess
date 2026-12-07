'use client';

import { X } from 'lucide-react';
import { useState } from 'react';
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
    <div className="rounded-lg border border-cyan-500/30 bg-slate-950/95 px-2.5 py-1.5 text-xs shadow-lg">
      <div className="text-muted-foreground">{point.year}</div>
      <div className="font-mono font-semibold text-cyan-300">{formatted}</div>
    </div>
  );
}

export function CountryDrawer({ iso3, onClose }: CountryDrawerProps) {
  const { data, isLoading, isError } = useCountryProfile(iso3);
  const [metric, setMetric] = useState<MetricKey>('inflation_pct');

  if (!iso3) return null;

  const series = data?.series_10y[metric] ?? [];

  return (
    <div
      data-testid="country-info-drawer"
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-border bg-card p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            {data?.flag_svg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.flag_svg}
                alt={`${data.name} flag`}
                className="h-9 w-13 rounded border border-border object-cover"
              />
            )}
            <div>
              <h2 className="text-lg font-semibold text-foreground">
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
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            Loading World Bank & country data...
          </div>
        ) : isError || !data ? (
          <div className="flex flex-1 items-center justify-center text-sm text-amber-300">
            Unable to load profile for {iso3}.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-border bg-secondary/40 p-3">
                <div className="text-muted-foreground">Capital</div>
                <div className="mt-0.5 font-medium text-foreground">
                  {data.capital}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-secondary/40 p-3">
                <div className="text-muted-foreground">Currency</div>
                <div className="mt-0.5 font-mono font-medium text-cyan-300">
                  {data.currency_code
                    ? `${data.currency_code} (${data.currency_name ?? ''})`
                    : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-secondary/40 p-3">
                <div className="text-muted-foreground">
                  GDP ({data.indicators.gdp_usd.year ?? 'N/A'})
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                  {formatCompactNumber(data.indicators.gdp_usd.value)}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-secondary/40 p-3">
                <div className="text-muted-foreground">
                  GDP / Capita ({data.indicators.gdp_per_capita_usd.year ?? 'N/A'})
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                  {formatCompactNumber(data.indicators.gdp_per_capita_usd.value)}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-secondary/40 p-3">
                <div className="text-muted-foreground">
                  Inflation ({data.indicators.inflation_pct.year ?? 'N/A'})
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-amber-300">
                  {data.indicators.inflation_pct.value !== null
                    ? `${data.indicators.inflation_pct.value.toFixed(2)}%`
                    : 'N/A'}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-secondary/40 p-3">
                <div className="text-muted-foreground">
                  Population ({data.indicators.population.year ?? 'N/A'})
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                  {formatPopulation(data.indicators.population.value)}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-secondary/30 p-3.5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold tracking-wide text-slate-200 uppercase">
                  10-Year World Bank Trend
                </h3>
                <div className="flex flex-wrap gap-1">
                  {(Object.keys(METRIC_LABELS) as MetricKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMetric(key)}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                        metric === key
                          ? 'bg-cyan-500/20 text-cyan-300'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {METRIC_LABELS[key]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={series}
                    margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(148,163,184,0.1)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="year"
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      width={52}
                      tickFormatter={(v: number) =>
                        metric === 'inflation_pct'
                          ? `${v}%`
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
                      fill="#22d3ee"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-background/50 px-3 py-2 text-[11px] text-muted-foreground">
              Source: {data.provenance.source} •{' '}
              {data.provenance.observation_date ?? 'N/A'} •{' '}
              {data.provenance.freshness_status}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
