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
    <div className="rounded-lg border border-cyan-500/30 bg-slate-950/95 px-2.5 py-1.5 text-xs shadow-lg">
      <div className="text-muted-foreground">{item.date}</div>
      <div className="font-mono font-semibold text-cyan-300">{item.rawRate}</div>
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

  const changeNum = data?.stats ? Number(data.stats.change_pct) : 0;

  return (
    <div
      data-testid="fx-history-panel"
      className="mt-4 rounded-xl border border-border bg-secondary/30 p-3.5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-slate-200 uppercase">
            Historical Trend ({from}/{to})
          </h3>
          {data?.provenance && (
            <p className="text-[11px] text-muted-foreground">
              {data.provenance.source}
              {data.provenance.observation_date
                ? ` • ${data.provenance.observation_date}`
                : ''}{' '}
              • {data.provenance.freshness_status}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-border bg-background/70 p-0.5">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.days}
              type="button"
              onClick={() => setDays(tf.days)}
              className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                days === tf.days
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center text-xs text-muted-foreground">
          Loading historical series...
        </div>
      ) : isError ? (
        <div className="flex h-40 items-center justify-center text-xs text-amber-300">
          Unable to load historical chart right now.
        </div>
      ) : data && !data.supported ? (
        <div
          data-testid="fx-history-unavailable"
          className="flex h-32 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background/40 px-4 text-center"
        >
          <p className="text-xs font-medium text-slate-300">
            Historical chart unavailable for this currency — spot rate only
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
            <div className="mb-2.5 grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-background/50 px-2 py-1.5">
                <div className="text-[10px] text-muted-foreground">Change</div>
                <div
                  className={`font-mono text-xs font-semibold ${
                    changeNum >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {changeNum >= 0 ? `+${data.stats.change_pct}%` : `${data.stats.change_pct}%`}
                </div>
              </div>
              <div className="rounded-lg bg-background/50 px-2 py-1.5">
                <div className="text-[10px] text-muted-foreground">High</div>
                <div className="font-mono text-xs font-semibold text-foreground">
                  {Number(data.stats.high).toFixed(4)}
                </div>
              </div>
              <div className="rounded-lg bg-background/50 px-2 py-1.5">
                <div className="text-[10px] text-muted-foreground">Low</div>
                <div className="font-mono text-xs font-semibold text-foreground">
                  {Number(data.stats.low).toFixed(4)}
                </div>
              </div>
              <div className="rounded-lg bg-background/50 px-2 py-1.5">
                <div className="text-[10px] text-muted-foreground">Daily Vol</div>
                <div className="font-mono text-xs font-semibold text-cyan-300">
                  {data.stats.volatility_pct}%
                </div>
              </div>
            </div>
          )}

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="fxAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(148,163,184,0.1)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="numericRate"
                  stroke="#22d3ee"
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
