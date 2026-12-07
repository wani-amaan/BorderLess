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
  if (r === null) return 'rgba(148,163,184,0.25)';
  if (r >= 0.7) return '#10b981';
  if (r >= 0.3) return '#22d3ee';
  if (r <= -0.7) return '#f43f5e';
  if (r <= -0.3) return '#fb923c';
  return 'rgba(148,163,184,0.45)';
}

function cellBg(r: number | null, isDiagonal: boolean): string {
  if (isDiagonal) return 'bg-cyan-500/20 text-cyan-200';
  if (r === null) return 'bg-slate-900/60 text-slate-500';
  if (r >= 0.7) return 'bg-emerald-500/25 text-emerald-200';
  if (r >= 0.3) return 'bg-cyan-500/18 text-cyan-200';
  if (r <= -0.7) return 'bg-rose-500/25 text-rose-200';
  if (r <= -0.3) return 'bg-amber-500/20 text-amber-200';
  return 'bg-slate-800/60 text-slate-300';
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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card/90 p-5 shadow-xl">
        <div>
          <h1 className="text-lg font-semibold text-foreground">
            Currency Return Correlations
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {data?.note ??
              'Shows historical daily-return co-movement — correlation does not imply causation.'}{' '}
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
              className="rounded-xl border border-input bg-secondary/70 px-3 py-1.5 font-mono text-sm text-foreground focus:border-cyan-500 focus:outline-none"
            >
              {CORRELATION_ECB_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-border bg-secondary/50 p-1">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.days}
                type="button"
                onClick={() => setDays(tf.days)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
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
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-border bg-card/70 text-sm text-muted-foreground">
          Computing Pearson correlations on aligned daily returns...
        </div>
      ) : isError || !data ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-border bg-card/70 text-sm text-amber-300">
          Unable to load correlation analysis right now.
        </div>
      ) : !data.supported ? (
        <div className="rounded-2xl border border-border bg-card/70 p-8 text-center text-sm text-slate-300">
          {data.unavailable_reason ?? 'Correlation series unavailable for this currency.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Relationship Network SVG */}
          <div className="rounded-2xl border border-border bg-card/90 p-4 shadow-xl lg:col-span-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Relationship Network ({base})
              </h2>
              <span className="text-[11px] text-muted-foreground">
                Click a node to inspect
              </span>
            </div>

            <svg
              viewBox="0 0 480 400"
              className="h-80 w-full"
              role="img"
              aria-label={`Currency correlation network for ${base}`}
            >
              {networkNodes.map(({ pair, x, y }) => {
                const isActive = activePair?.currency === pair.currency;
                const width =
                  pair.pearson_r !== null
                    ? 1.2 + Math.abs(pair.pearson_r) * 3.2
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
                  r={26}
                  fill="#0e7490"
                  stroke="#22d3ee"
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
                      r={isActive ? 22 : 18}
                      fill={isActive ? '#1e293b' : '#0f172a'}
                      stroke={edgeColor(pair.pearson_r)}
                      strokeWidth={isActive ? 2.8 : 1.8}
                    />
                    <text
                      x={x}
                      y={y + 4}
                      textAnchor="middle"
                      className="fill-slate-100 font-mono text-[11px] font-semibold"
                    >
                      {pair.currency}
                    </text>
                  </g>
                );
              })}
            </svg>

            {activePair && (
              <div
                data-testid="corr-selected-detail"
                className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/25 bg-slate-950/75 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-cyan-300">
                    {base} / {activePair.currency}
                  </span>{' '}
                  • r ={' '}
                  <span className="font-mono font-semibold text-foreground">
                    {activePair.pearson_r !== null
                      ? activePair.pearson_r.toFixed(4)
                      : 'N/A'}
                  </span>{' '}
                  ({activePair.overlap_days}d • {activePair.strength})
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPairChart(base, activePair.currency)}
                  className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-2.5 py-1 font-medium text-cyan-300 hover:bg-cyan-500/25"
                >
                  Open Pair Chart
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Right: Color-coded Correlation Grid */}
          <div className="rounded-2xl border border-border bg-card/90 p-4 shadow-xl lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Correlation Matrix (Daily Returns)
              </h2>
              <span className="text-[11px] text-muted-foreground">
                {data.provenance.source} • {data.provenance.observation_date ?? 'N/A'} •{' '}
                {data.provenance.freshness_status}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table
                data-testid="correlation-matrix-table"
                className="w-full border-separate border-spacing-1 text-center font-mono text-[11px]"
              >
                <thead>
                  <tr>
                    <th className="p-1.5 text-left text-muted-foreground">CCY</th>
                    {matrixCurrencies.map((col) => (
                      <th key={`h-${col}`} className="p-1.5 text-slate-300">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrixCurrencies.map((row) => (
                    <tr key={`r-${row}`}>
                      <th className="p-1.5 text-left text-slate-300">{row}</th>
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
                              className={`w-full rounded-md px-1.5 py-2 transition-opacity ${cellBg(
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
