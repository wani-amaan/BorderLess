'use client';

import { ArrowUpRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CORRELATION_ECB_CURRENCIES } from '@/lib/adapters/frankfurter';
import { useFxCorrelations } from '@/lib/hooks/useBorderlessApi';
import type { CorrelationPair } from '@/lib/schemas';

interface CorrelationsViewProps {
  onOpenPairChart: (from: string, to: string) => void;
}

const TIMEFRAMES: Array<{ label: string; days: 30 | 90 | 365 }> = [
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: '1Y', days: 365 },
];

function edgeColor(r: number | null): string {
  if (r === null) return 'rgba(92,100,112,0.35)';
  if (r >= 0.7) return '#15803d';
  if (r >= 0.3) return '#0f4c5c';
  if (r <= -0.7) return '#b91c1c';
  if (r <= -0.3) return '#b45309';
  return 'rgba(92,100,112,0.5)';
}

function cellBg(r: number | null, isDiagonal: boolean): string {
  if (isDiagonal) return 'bg-[#0f4c5c]/12 text-[#0f4c5c] font-semibold';
  if (r === null) return 'bg-[#f4f1ea] text-muted-foreground';
  if (r >= 0.7) return 'bg-emerald-100 text-emerald-900';
  if (r >= 0.3) return 'bg-cyan-100/80 text-[#0f4c5c]';
  if (r <= -0.7) return 'bg-rose-100 text-rose-900';
  if (r <= -0.3) return 'bg-amber-100 text-amber-900';
  return 'bg-[#f8f6f1] text-foreground';
}

export function CorrelationsView({ onOpenPairChart }: CorrelationsViewProps) {
  const [base, setBase] = useState('USD');
  const [days, setDays] = useState<30 | 90 | 365>(90);
  const [selectedPeer, setSelectedPeer] = useState<string | null>(null);

  const { data, isLoading, isError } = useFxCorrelations(base, days);

  const topPeers: CorrelationPair[] = useMemo(
    () => (data?.pairs ?? []).slice(0, 12),
    [data]
  );

  const activePair = useMemo(() => {
    if (!data?.pairs.length) return null;
    return (
      data.pairs.find((p) => p.currency === selectedPeer) ?? data.pairs[0]
    );
  }, [data, selectedPeer]);

  const matrixCurrencies = useMemo(() => {
    const list = [base, ...topPeers.slice(0, 8).map((p) => p.currency)];
    return Array.from(new Set(list));
  }, [base, topPeers]);

  const cellLookup = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const c of data?.matrix ?? []) {
      map.set(`${c.a}|${c.b}`, c.pearson_r);
    }
    return map;
  }, [data]);

  const networkNodes = useMemo(() => {
    const cx = 240;
    const cy = 200;
    const radius = 148;
    return topPeers.map((pair, idx) => {
      const angle = (idx / Math.max(1, topPeers.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        pair,
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      };
    });
  }, [topPeers]);

  return (
    <div data-testid="correlations-view" className="space-y-5">
      <div className="surface-elevated flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="min-w-0">
          <h1 className="font-display text-xl font-medium text-foreground sm:text-2xl">
            Currency Return Correlations
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {data?.note ??
              'Shows historical daily-return co-movement \u2014 correlation does not imply causation.'}{' '}
            Requires &ge; {data?.min_overlap_days ?? 15} overlapping trading days.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="corr-base-select"
              className="text-xs font-medium text-muted-foreground"
            >
              Base:
            </label>
            <select
              id="corr-base-select"
              value={base}
              onChange={(e) => {
                setBase(e.target.value);
                setSelectedPeer(null);
              }}
              className="h-10 rounded-lg border border-input bg-[#f8f6f1] px-3 font-mono text-sm font-medium text-foreground focus:border-primary focus:bg-white focus:outline-none sm:h-9"
            >
              {CORRELATION_ECB_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-0.5 rounded-lg border border-border bg-[#f8f6f1] p-1">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.days}
                type="button"
                onClick={() => setDays(tf.days)}
                className={`min-h-[36px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors sm:min-h-0 ${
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
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-xl border border-border bg-card lg:col-span-5" />
          <div className="h-80 animate-pulse rounded-xl border border-border bg-card lg:col-span-7" />
        </div>
      ) : isError || !data ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-amber-600/25 bg-amber-50 p-4 text-center text-sm text-amber-800">
          Unable to load correlation analysis right now.
        </div>
      ) : !data.supported ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-foreground sm:p-8">
          {data.unavailable_reason ?? 'Correlation series unavailable for this currency.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Relationship Network SVG */}
          <div className="surface-elevated min-w-0 rounded-xl border border-border bg-card p-4 lg:col-span-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-medium text-foreground">
                Relationship Network ({base})
              </h2>
              <span className="text-[11px] text-muted-foreground">
                Click a node to inspect
              </span>
            </div>

            <div className="rounded-lg border border-border/80 bg-[#f8f6f1] p-1">
              <svg
                viewBox="0 0 480 400"
                className="h-auto max-h-76 w-full"
                role="img"
                aria-label={`Currency correlation network for ${base}`}
              >
                {networkNodes.map(({ pair, x, y }) => {
                  const isActive = activePair?.currency === pair.currency;
                  const width =
                    pair.pearson_r !== null
                      ? 1.2 + Math.abs(pair.pearson_r) * 3.0
                      : 1;
                  return (
                    <line
                      key={`edge-${pair.currency}`}
                      x1={240}
                      y1={200}
                      x2={x}
                      y2={y}
                      stroke={edgeColor(pair.pearson_r)}
                      strokeWidth={isActive ? width + 1.5 : width}
                      strokeDasharray={pair.pearson_r === null ? '4 4' : undefined}
                      strokeOpacity={isActive ? 1 : 0.72}
                      className="cursor-pointer"
                      onClick={() => setSelectedPeer(pair.currency)}
                    />
                  );
                })}

                {/* Center Base Node */}
                <g>
                  <circle
                    cx={240}
                    cy={200}
                    r={25}
                    fill="#0f4c5c"
                    stroke="#09323d"
                    strokeWidth={2}
                  />
                  <text
                    x={240}
                    y={204}
                    textAnchor="middle"
                    className="fill-white font-mono text-xs font-bold"
                  >
                    {base}
                  </text>
                </g>

                {/* Peer Nodes */}
                {networkNodes.map(({ pair, x, y }) => {
                  const isActive = activePair?.currency === pair.currency;
                  return (
                    <g
                      key={`node-${pair.currency}`}
                      data-testid={`corr-node-${pair.currency}`}
                      className="cursor-pointer"
                      onClick={() => setSelectedPeer(pair.currency)}
                    >
                      <circle
                        cx={x}
                        cy={y}
                        r={isActive ? 21 : 18}
                        fill={isActive ? '#0f4c5c' : '#ffffff'}
                        stroke={edgeColor(pair.pearson_r)}
                        strokeWidth={isActive ? 2.6 : 1.8}
                      />
                      <text
                        x={x}
                        y={y + 4}
                        textAnchor="middle"
                        className={`font-mono text-[11px] font-semibold ${
                          isActive ? 'fill-white' : 'fill-[#111827]'
                        }`}
                      >
                        {pair.currency}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {activePair && (
              <div
                data-testid="corr-selected-detail"
                className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-[#f6f4ee] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-primary">
                    {base} / {activePair.currency}
                  </span>{' '}
                  {'\u2022'} r ={' '}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {activePair.pearson_r !== null
                      ? activePair.pearson_r.toFixed(4)
                      : 'N/A'}
                  </span>{' '}
                  <span className="text-muted-foreground">
                    ({activePair.overlap_days}d {'\u2022'} {activePair.strength})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPairChart(base, activePair.currency)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-primary px-2.5 py-1 font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:min-h-0"
                >
                  Open Pair Chart
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Right: Color-coded Correlation Grid */}
          <div className="surface-elevated min-w-0 rounded-xl border border-border bg-card p-4 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-medium text-foreground">
                Correlation Matrix (Daily Returns)
              </h2>
              <span className="font-mono text-[10px] text-muted-foreground break-words">
                {data.provenance.source} {'\u2022'} {data.provenance.observation_date ?? 'N/A'} {'\u2022'}{' '}
                {data.provenance.freshness_status}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table
                data-testid="correlation-matrix-table"
                className="w-full min-w-[460px] border-separate border-spacing-1 text-center font-mono text-[11px] tabular-nums"
              >
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 bg-card p-1.5 text-left text-muted-foreground">
                      CCY
                    </th>
                    {matrixCurrencies.map((col) => (
                      <th key={`h-${col}`} className="p-1.5 text-foreground">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrixCurrencies.map((row) => (
                    <tr key={`r-${row}`}>
                      <th className="sticky left-0 z-10 bg-card p-1.5 text-left text-foreground">
                        {row}
                      </th>
                      {matrixCurrencies.map((col) => {
                        const val = cellLookup.get(`${row}|${col}`) ?? null;
                        const isDiag = row === col;
                        return (
                          <td key={`${row}-${col}`}>
                            <button
                              type="button"
                              disabled={isDiag}
                              onClick={() => {
                                if (row === base && col !== base) setSelectedPeer(col);
                                else if (col === base && row !== base) setSelectedPeer(row);
                                else if (!isDiag) onOpenPairChart(row, col);
                              }}
                              className={`min-h-[34px] w-full rounded px-1.5 py-2 transition-opacity sm:min-h-0 ${cellBg(
                                val,
                                isDiag
                              )} ${isDiag ? 'cursor-default' : 'hover:opacity-80'}`}
                            >
                              {val !== null ? val.toFixed(2) : 'N/A'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
