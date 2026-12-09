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
    <div className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs shadow-md">
      <div className="font-medium text-foreground">
        {row.name} ({row.year ?? 'N/A'})
      </div>
      <div className="font-mono font-semibold text-primary tabular-nums">
        {formatted}
      </div>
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

  const slotProfiles = [
    q1.data ? { slotKey: `slot1-${q1.data.iso3}`, profile: q1.data } : null,
    q2.data ? { slotKey: `slot2-${q2.data.iso3}`, profile: q2.data } : null,
    slot3 && q3.data ? { slotKey: `slot3-${q3.data.iso3}`, profile: q3.data } : null,
  ].filter((item): item is { slotKey: string; profile: CountryProfileResponse } => Boolean(item));

  const profiles = slotProfiles.map((s) => s.profile);

  const chartData = slotProfiles.map(({ slotKey, profile: p }, idx) => ({
    slotKey,
    name: profiles.filter((x) => x.iso3 === p.iso3).length > 1 ? `${p.name} (#${idx + 1})` : p.name,
    value: p.indicators[metric].value,
    year: p.indicators[metric].year,
  }));

  const selectors = [
    { label: 'Country 1', value: slot1, onChange: setSlot1, allowNone: false },
    { label: 'Country 2', value: slot2, onChange: setSlot2, allowNone: false },
    { label: 'Country 3 (Optional)', value: slot3, onChange: setSlot3, allowNone: true },
  ];

  return (
    <div data-testid="compare-countries-view" className="space-y-5">
      <div className="surface-elevated rounded-xl border border-border bg-card p-4 sm:p-5">
        <h1 className="font-display text-xl font-medium text-foreground sm:text-2xl">
          Compare Countries Side by Side
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Select 2&ndash;3 countries to compare live currency rates vs USD and the
          latest non-null World Bank macro indicators.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {selectors.map((sel) => (
            <div key={sel.label}>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                {sel.label}
              </label>
              <select
                aria-label={sel.label}
                value={sel.value}
                onChange={(e) => sel.onChange(e.target.value)}
                className="h-11 w-full rounded-lg border border-input bg-[#f8f6f1] px-3 text-sm text-foreground transition-colors focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 focus:outline-none sm:h-10"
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
      <div className="surface-elevated overflow-x-auto rounded-xl border border-border bg-card">
        <p className="border-b border-border/60 bg-[#faf9f6] px-4 py-1.5 text-[11px] text-muted-foreground sm:hidden">
          Swipe horizontally to view all selected countries
        </p>
        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-[#f6f4ee] text-xs text-muted-foreground">
              <th className="sticky left-0 z-10 max-w-[132px] bg-[#f6f4ee] px-3 py-3 font-medium sm:max-w-none sm:px-4">
                Indicator
              </th>
              {slotProfiles.map(({ slotKey, profile: p }) => (
                <th key={slotKey} className="px-3 py-3 font-semibold text-foreground sm:px-4">
                  <div className="flex items-center gap-2">
                    {p.flag_svg && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.flag_svg}
                        alt={`${p.name} flag`}
                        className="h-4 w-6 shrink-0 rounded-xs border border-border object-cover"
                      />
                    )}
                    <span className="font-display text-sm font-medium sm:text-base">
                      {p.name}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/80 text-xs sm:text-sm">
            <tr className="transition-colors hover:bg-[#faf9f6]">
              <td className="sticky left-0 z-10 max-w-[132px] bg-card px-3 py-3 text-muted-foreground sm:max-w-none sm:px-4">
                Currency &amp; Rate vs USD
              </td>
              {slotProfiles.map(({ slotKey, profile: p }) => {
                const code = p.currency_code;
                const rate =
                  code === 'USD'
                    ? '1'
                    : code && usdRates?.rates[code]
                    ? usdRates.rates[code]
                    : null;
                return (
                  <td key={slotKey} className="px-3 py-3 font-mono font-medium text-primary tabular-nums sm:px-4">
                    {code ? (
                      <>
                        {code}{' '}
                        <span className="text-muted-foreground">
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
            <tr className="transition-colors hover:bg-[#faf9f6]">
              <td className="sticky left-0 z-10 max-w-[132px] bg-card px-3 py-3 text-muted-foreground sm:max-w-none sm:px-4">
                Inflation (%)
              </td>
              {slotProfiles.map(({ slotKey, profile: p }) => (
                <td key={slotKey} className="px-3 py-3 font-mono tabular-nums sm:px-4">
                  {p.indicators.inflation_pct.value !== null
                    ? `${p.indicators.inflation_pct.value.toFixed(2)}% (${p.indicators.inflation_pct.year})`
                    : 'N/A'}
                </td>
              ))}
            </tr>
            <tr className="transition-colors hover:bg-[#faf9f6]">
              <td className="sticky left-0 z-10 max-w-[132px] bg-card px-3 py-3 text-muted-foreground sm:max-w-none sm:px-4">
                GDP (Current USD)
              </td>
              {slotProfiles.map(({ slotKey, profile: p }) => (
                <td key={slotKey} className="px-3 py-3 font-mono tabular-nums sm:px-4">
                  {p.indicators.gdp_usd.value !== null
                    ? `${formatCompactNumber(p.indicators.gdp_usd.value)} (${p.indicators.gdp_usd.year})`
                    : 'N/A'}
                </td>
              ))}
            </tr>
            <tr className="transition-colors hover:bg-[#faf9f6]">
              <td className="sticky left-0 z-10 max-w-[132px] bg-card px-3 py-3 text-muted-foreground sm:max-w-none sm:px-4">
                GDP per Capita
              </td>
              {slotProfiles.map(({ slotKey, profile: p }) => (
                <td key={slotKey} className="px-3 py-3 font-mono tabular-nums sm:px-4">
                  {p.indicators.gdp_per_capita_usd.value !== null
                    ? `${formatCompactNumber(p.indicators.gdp_per_capita_usd.value)} (${p.indicators.gdp_per_capita_usd.year})`
                    : 'N/A'}
                </td>
              ))}
            </tr>
            <tr className="transition-colors hover:bg-[#faf9f6]">
              <td className="sticky left-0 z-10 max-w-[132px] bg-card px-3 py-3 text-muted-foreground sm:max-w-none sm:px-4">
                Population
              </td>
              {slotProfiles.map(({ slotKey, profile: p }) => (
                <td key={slotKey} className="px-3 py-3 font-mono tabular-nums sm:px-4">
                  {p.indicators.population.value !== null
                    ? `${formatPopulation(p.indicators.population.value)} (${p.indicators.population.year})`
                    : 'N/A'}
                </td>
              ))}
            </tr>
            <tr className="transition-colors hover:bg-[#faf9f6]">
              <td className="sticky left-0 z-10 max-w-[132px] bg-card px-3 py-3 text-muted-foreground sm:max-w-none sm:px-4">
                Capital / Region
              </td>
              {slotProfiles.map(({ slotKey, profile: p }) => (
                <td key={slotKey} className="px-3 py-3 text-foreground sm:px-4">
                  {p.capital} {'\u2022'} {p.region}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Comparison Chart */}
      <div className="surface-elevated rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-medium text-foreground">
              Visual Indicator Comparison
            </h2>
            <p className="font-mono text-[11px] text-muted-foreground">
              Source: World Bank Open Data &amp; ExchangeRate-API
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-[#f8f6f1] p-1">
            {(Object.keys(COMPARE_METRICS) as CompareMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`min-h-[36px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors sm:min-h-0 ${
                  metric === m
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {COMPARE_METRICS[m]}
              </button>
            ))}
          </div>
        </div>

        <div className="h-52 w-full sm:h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
            >
              <CartesianGrid
                stroke="rgba(17,24,39,0.08)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: '#111827', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fill: '#5c6470', fontSize: 11 }}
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
                fill="#0F4C5C"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
