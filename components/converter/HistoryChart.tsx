'use client';

import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFxHistory } from '@/lib/hooks/useBorderlessApi';

interface HistoryChartProps {
  from: string;
  to: string;
}

const TIMEFRAMES: Array<{ label: string; days: 30 | 90 | 365 }> = [
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: '1Y', days: 365 },
];

interface TooltipPayloadItem {
  value?: number;
  payload?: { date: string; numericRate: number; rawRate: string };
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs shadow-md">
      <div className="text-[11px] text-muted-foreground">{item.date}</div>
      <div className="font-mono font-semibold text-primary tabular-nums">
        {item.rawRate}
      </div>
    </div>
  );
}

export function HistoryChart({ from, to }: HistoryChartProps) {
  const [days, setDays] = useState<30 | 90 | 365>(90);
  const { data, isLoading, isError } = useFxHistory(from, to, days);

  const chartData =
    data?.series.map((p) => ({
      date: p.date,
      numericRate: Number(p.rate),
      rawRate: p.rate,
    })) ?? [];

  const sameCurrency = from.toUpperCase() === to.toUpperCase();
  const changeNum = data?.stats ? Number(data.stats.change_pct) : 0;

  return (
    <div
      data-testid="fx-history-panel"
      className="mt-4 min-w-0 overflow-hidden rounded-xl border border-border/80 bg-[#f8f6f1] p-3 sm:p-3.5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
            Historical Trend ({from}/{to})
          </h3>
          {data?.provenance && (
            <p className="font-mono text-[10px] text-muted-foreground break-words">
              {data.provenance.source}
              {data.provenance.observation_date
                ? ` \u2022 ${data.provenance.observation_date}`
                : ''}{' '}
              {'\u2022'} {data.provenance.freshness_status}
            </p>
          )}
        </div>

        <div className="flex items-center gap-0.5 rounded-lg border border-border bg-white p-0.5">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.days}
              type="button"
              onClick={() => setDays(tf.days)}
              className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors sm:min-h-0 ${
                days === tf.days
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {sameCurrency ? (
        <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-border bg-white/80 px-4 text-center text-xs text-muted-foreground">
          Select two different currencies to view historical trend.
        </div>
      ) : isLoading ? (
        <div className="space-y-2.5 py-2">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-11 animate-pulse rounded-lg bg-white/80" />
            ))}
          </div>
          <div className="h-36 animate-pulse rounded-lg bg-white/80" />
        </div>
      ) : isError ? (
        <div className="flex h-40 items-center justify-center rounded-lg border border-amber-600/25 bg-amber-50/70 px-4 text-xs text-amber-800">
          Unable to load historical chart right now.
        </div>
      ) : data && !data.supported ? (
        <div
          data-testid="fx-history-unavailable"
          className="flex h-32 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-white/80 px-4 text-center"
        >
          <p className="text-xs font-medium text-foreground">
            Historical chart unavailable for this currency &mdash; spot rate only
          </p>
          {data.unavailable_reason && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              {data.unavailable_reason}
            </p>
          )}
        </div>
      ) : (
        <>
          {data?.stats && (
            <div className="mb-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
              <div className="rounded-lg border border-border/70 bg-white px-2 py-1.5">
                <div className="text-[10px] font-medium text-muted-foreground uppercase">
                  Change
                </div>
                <div
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    changeNum >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {changeNum >= 0
                    ? `+${data.stats.change_pct}%`
                    : `${data.stats.change_pct}%`}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 bg-white px-2 py-1.5">
                <div className="text-[10px] font-medium text-muted-foreground uppercase">
                  High
                </div>
                <div className="font-mono text-xs font-semibold text-foreground tabular-nums">
                  {Number(data.stats.high).toFixed(4)}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 bg-white px-2 py-1.5">
                <div className="text-[10px] font-medium text-muted-foreground uppercase">
                  Low
                </div>
                <div className="font-mono text-xs font-semibold text-foreground tabular-nums">
                  {Number(data.stats.low).toFixed(4)}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 bg-white px-2 py-1.5">
                <div className="text-[10px] font-medium text-muted-foreground uppercase">
                  Daily Vol
                </div>
                <div className="font-mono text-xs font-semibold text-primary tabular-nums">
                  {data.stats.volatility_pct}%
                </div>
              </div>
            </div>
          )}

          <div className="h-40 w-full rounded-lg border border-border/70 bg-white p-2 sm:h-44">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="fxAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F4C5C" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0F4C5C" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(17,24,39,0.08)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#5c6470', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: '#5c6470', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="numericRate"
                  stroke="#0F4C5C"
                  strokeWidth={2}
                  fill="url(#fxAreaGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
