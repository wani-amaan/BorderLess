import Decimal from 'decimal.js';
import type { FxHistoryStats, FxSeriesPoint } from '@/lib/schemas';

Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

function toDecimal(value: string | number, label: string): Decimal {
  try {
    const d = new Decimal(value);
    if (!d.isFinite()) {
      throw new Error(`${label} must be finite`);
    }
    return d;
  } catch {
    throw new Error(`Invalid numeric value for ${label}`);
  }
}

export function convertAmount(
  amount: string | number,
  rate: string | number,
  decimalPlaces = 4
): string {
  const amt = toDecimal(amount, 'amount');
  const fxRate = toDecimal(rate, 'rate');

  if (amt.isNegative()) {
    throw new Error('Amount cannot be negative');
  }
  if (fxRate.lte(0)) {
    throw new Error('Exchange rate must be greater than zero');
  }

  return amt.times(fxRate).toDecimalPlaces(decimalPlaces, Decimal.ROUND_HALF_UP).toFixed(decimalPlaces);
}

export function computeCrossRate(
  fromPerBase: string | number,
  toPerBase: string | number,
  decimalPlaces = 6
): string {
  const fromRate = toDecimal(fromPerBase, 'fromPerBase');
  const toRate = toDecimal(toPerBase, 'toPerBase');

  if (fromRate.lte(0) || toRate.lte(0)) {
    throw new Error('Base rates must be greater than zero');
  }

  if (fromRate.equals(toRate)) {
    return '1';
  }

  return toRate.div(fromRate).toDecimalPlaces(decimalPlaces, Decimal.ROUND_HALF_UP).toString();
}

export function computeInverseRate(
  rate: string | number,
  decimalPlaces = 6
): string {
  const fxRate = toDecimal(rate, 'rate');
  if (fxRate.lte(0)) {
    throw new Error('Exchange rate must be greater than zero');
  }
  if (fxRate.equals(1)) {
    return '1';
  }
  return new Decimal(1).div(fxRate).toDecimalPlaces(decimalPlaces, Decimal.ROUND_HALF_UP).toString();
}

export function computeHistoryStats(
  series: FxSeriesPoint[]
): FxHistoryStats | null {
  if (series.length === 0) {
    return null;
  }

  const sorted = [...series].sort((a, b) => a.date.localeCompare(b.date));
  const decimals = sorted.map((point) => {
    const rate = toDecimal(point.rate, `rate@${point.date}`);
    if (rate.lte(0)) {
      throw new Error(`Historical rate must be positive at ${point.date}`);
    }
    return rate;
  });

  const first = decimals[0];
  const last = decimals[decimals.length - 1];
  let high = first;
  let low = first;

  for (const val of decimals) {
    if (val.gt(high)) high = val;
    if (val.lt(low)) low = val;
  }

  const changePct = last
    .minus(first)
    .div(first)
    .times(100)
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    .toFixed(2);

  if (decimals.length < 3) {
    return {
      change_pct: changePct,
      high: high.toDecimalPlaces(6, Decimal.ROUND_HALF_UP).toString(),
      low: low.toDecimalPlaces(6, Decimal.ROUND_HALF_UP).toString(),
      volatility_pct: '0.00',
    };
  }

  const dailyReturnPcts: Decimal[] = [];
  for (let i = 1; i < decimals.length; i++) {
    const prev = decimals[i - 1];
    const curr = decimals[i];
    dailyReturnPcts.push(curr.minus(prev).div(prev).times(100));
  }

  const count = new Decimal(dailyReturnPcts.length);
  const mean = dailyReturnPcts
    .reduce((acc, val) => acc.plus(val), new Decimal(0))
    .div(count);

  const varianceSum = dailyReturnPcts.reduce(
    (acc, val) => acc.plus(val.minus(mean).pow(2)),
    new Decimal(0)
  );

  // Sample standard deviation of daily percentage returns
  const sampleStdDev = varianceSum
    .div(dailyReturnPcts.length - 1)
    .sqrt()
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    .toFixed(2);

  return {
    change_pct: changePct,
    high: high.toDecimalPlaces(6, Decimal.ROUND_HALF_UP).toString(),
    low: low.toDecimalPlaces(6, Decimal.ROUND_HALF_UP).toString(),
    volatility_pct: sampleStdDev,
  };
}
