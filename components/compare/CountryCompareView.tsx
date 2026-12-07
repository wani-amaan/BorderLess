'use client';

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
import {
  useCountryMetaList,
  useCountryProfile,
  useFxRates,
} from '@/lib/hooks/useBorderlessApi';
import type { CountryProfileResponse } from '@/lib/schemas';

type CompareMetric =
  | 'inflation_pct'
  | 'gdp_per_capita_usd'
  | 'gdp_usd'
  | 'population';

const COMPARE_METRICS: Record<CompareMetric, string> = {
  inflation_pct: 'Inflation (%)',
  gdp_per_capita_usd: 'GDP / Capita (USD)',
  gdp_usd: 'GDP (USD)',
  population: 'Population',
};

function CompareTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { name: string; value: number | null; year: number | null } }>;
  metric: CompareMetric;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  let formatted = 'N/A';
  if (row.value !== null) {
    if (metric === 'inflation_pct') formatted = `${row.value.toFixed(2)}%`;
    else if (metric === 'population') formatted = formatPopulation(row.value);
    else formatted = formatCompactNumber(row.value);
  }

  return (
    <div className="rounded-lg border border-cyan-500/30 bg-slate-950/95 px-2.5 py-1.5 text-xs shadow-lg">
      <div className="font-medium text-foreground">
        {row.name} ({row.year ?? 'N/A'})
      </div>
      <div className="font-mono font-semibold text-cyan-300">{formatted}</div>
    </div>
  );
}

export function CountryCompareView() {
  const { data: countriesMeta = [] } = useCountryMetaList();
  const { data: usdRates } = useFxRates('USD');

  const [slot1, setSlot1] = useState('IND');
  const [slot2, setSlot2] = useState('USA');
  const [slot3, setSlot3] = useState('DEU');
  const [metric, setMetric] = useState<CompareMetric>('inflation_pct');

  const q1 = useCountryProfile(slot1);
  const q2 = useCountryProfile(slot2);
  const q3 = useCountryProfile(slot3 || null);

  const profiles = [q1.data, q2.data, slot3 ? q3.data : undefined].filter(
    (p): p is CountryProfileResponse => Boolean(p)
  );

  const chartData = profiles.map((p) => ({
    name: p.name,
    value: p.indicators[metric].value,
    year: p.indicators[metric].year,
  }));

  const selectors = [
    { label: 'Country 1', value: slot1, onChange: setSlot1, allowNone: false },
    { label: 'Country 2', value: slot2, onChange: setSlot2, allowNone: false },
    { label: 'Country 3 (Optional)', value: slot3, onChange: setSlot3, allowNone: true },
  ];

  return (
    <div data-testid="compare-countries-view" className="space-y-6">
      <div className="rounded-2xl border border-border bg-card/90 p-5 shadow-xl">
        <h1 className="text-lg font-semibold text-foreground">
          Compare Countries Side by Side
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Select 2–3 countries to compare live currency rates vs USD and the
          latest non-null World Bank macro indicators.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {selectors.map((sel) => (
            <div key={sel.label}>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                {sel.label}
              </label>
              <select
                aria-label={sel.label}
                value={sel.value}
                onChange={(e) => sel.onChange(e.target.value)}
                className="w-full rounded-xl border border-input bg-secondary/70 px-3 py-2 text-sm text-foreground focus:border-cyan-500 focus:outline-none"
              >
                {sel.allowNone && <option value="">None (2 countries)</option>}
                {countriesMeta.map((c) => (
                  <option key={c.iso3} value={c.iso3}>
                    {c.name} ({c.iso3})
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-card/90 shadow-xl">
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/40 text-xs text-muted-foreground">
              <th className="px-4 py-3 font-medium">Indicator</th>
              {profiles.map((p) => (
                <th key={p.iso3} className="px-4 py-3 font-semibold text-foreground">
                  <div className="flex items-center gap-2">
                    {p.flag_svg && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.flag_svg}
                        alt={`${p.name} flag`}
                        className="h-4 w-6 rounded-xs border border-border object-cover"
                      />
                    )}
                    <span>{p.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs sm:text-sm">
            <tr>
              <td className="px-4 py-3 text-muted-foreground">
                Currency & Rate vs USD
              </td>
              {profiles.map((p) => {
                const code = p.currency_code;
                const rate =
                  code === 'USD'
                    ? '1'
                    : code && usdRates?.rates[code]
                    ? usdRates.rates[code]
                    : null;
                return (
                  <td key={p.iso3} className="px-4 py-3 font-mono text-cyan-300">
                    {code ? (
                      <>
                        {code}{' '}
                        <span className="text-slate-300">
                          {rate ? `(1 USD = ${Number(rate).toFixed(4)})` : ''}
                        </span>
                      </>
                    ) : (
                      'N/A'
                    )}
                  </td>
                );
              })}
            </tr>
            <tr>
              <td className="px-4 py-3 text-muted-foreground">Inflation (%)</td>
              {profiles.map((p) => (
                <td key={p.iso3} className="px-4 py-3 font-mono">
                  {p.indicators.inflation_pct.value !== null
                    ? `${p.indicators.inflation_pct.value.toFixed(2)}% (${p.indicators.inflation_pct.year})`
                    : 'N/A'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 text-muted-foreground">GDP (Current USD)</td>
              {profiles.map((p) => (
                <td key={p.iso3} className="px-4 py-3 font-mono">
                  {p.indicators.gdp_usd.value !== null
                    ? `${formatCompactNumber(p.indicators.gdp_usd.value)} (${p.indicators.gdp_usd.year})`
                    : 'N/A'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 text-muted-foreground">GDP per Capita</td>
              {profiles.map((p) => (
                <td key={p.iso3} className="px-4 py-3 font-mono">
                  {p.indicators.gdp_per_capita_usd.value !== null
                    ? `${formatCompactNumber(p.indicators.gdp_per_capita_usd.value)} (${p.indicators.gdp_per_capita_usd.year})`
                    : 'N/A'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 text-muted-foreground">Population</td>
              {profiles.map((p) => (
                <td key={p.iso3} className="px-4 py-3 font-mono">
                  {p.indicators.population.value !== null
                    ? `${formatPopulation(p.indicators.population.value)} (${p.indicators.population.year})`
                    : 'N/A'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 text-muted-foreground">Capital / Region</td>
              {profiles.map((p) => (
                <td key={p.iso3} className="px-4 py-3 text-slate-300">
                  {p.capital} • {p.region}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Comparison Chart */}
      <div className="rounded-2xl border border-border bg-card/90 p-5 shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Visual Indicator Comparison
            </h2>
            <p className="text-xs text-muted-foreground">
              Source: World Bank Open Data & ExchangeRate-API
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-secondary/50 p-1">
            {(Object.keys(COMPARE_METRICS) as CompareMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  metric === m
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {COMPARE_METRICS[m]}
              </button>
            ))}
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
            >
              <CartesianGrid
                stroke="rgba(148,163,184,0.1)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: '#cbd5e1', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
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
              <Tooltip content={<CompareTooltip metric={metric} />} />
              <Bar
                dataKey="value"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
