import Decimal from 'decimal.js';
import type {
  CorrelationMatrixCell,
  CorrelationPair,
  CorrelationStrength,
  FxSeriesPoint,
} from '@/lib/schemas';

export const DEFAULT_MIN_OVERLAP_DAYS = 15;

export function computeDailyReturns(
  series: FxSeriesPoint[]
): Map<string, number> {
  const deduped = new Map<string, Decimal>();

  const sorted = [...series].sort((a, b) => a.date.localeCompare(b.date));
  for (const point of sorted) {
    try {
      const rate = new Decimal(point.rate);
      if (rate.isFinite() && rate.gt(0)) {
        deduped.set(point.date, rate);
      }
    } catch {
      // Skip malformed observations rather than corrupting alignment
    }
  }

  const entries = Array.from(deduped.entries()).sort((a, b) =>
    a[0].localeCompare(b[0])
  );
  const returns = new Map<string, number>();

  for (let i = 1; i < entries.length; i++) {
    const [date, curr] = entries[i];
    const [, prev] = entries[i - 1];
    const pctReturn = curr.minus(prev).div(prev).toNumber();
    if (Number.isFinite(pctReturn)) {
      returns.set(date, pctReturn);
    }
  }

  return returns;
}

export function classifyCorrelation(
  pearsonR: number | null,
  overlapDays: number,
  minOverlapDays = DEFAULT_MIN_OVERLAP_DAYS
): CorrelationStrength {
  if (pearsonR === null || overlapDays < minOverlapDays) {
    return 'INSUFFICIENT';
  }
  if (pearsonR >= 0.7) return 'STRONG_POS';
  if (pearsonR >= 0.3) return 'MODERATE_POS';
  if (pearsonR <= -0.7) return 'STRONG_NEG';
  if (pearsonR <= -0.3) return 'MODERATE_NEG';
  return 'WEAK';
}

export function computePearsonFromReturns(
  returnsA: Map<string, number>,
  returnsB: Map<string, number>,
  minOverlapDays = DEFAULT_MIN_OVERLAP_DAYS
): {
  pearson_r: number | null;
  overlap_days: number;
  strength: CorrelationStrength;
} {
  const alignedA: number[] = [];
  const alignedB: number[] = [];

  for (const [date, valA] of returnsA.entries()) {
    const valB = returnsB.get(date);
    if (valB !== undefined) {
      alignedA.push(valA);
      alignedB.push(valB);
    }
  }

  const overlapDays = alignedA.length;
  if (overlapDays < minOverlapDays) {
    return {
      pearson_r: null,
      overlap_days: overlapDays,
      strength: 'INSUFFICIENT',
    };
  }

  const meanA = alignedA.reduce((sum, x) => sum + x, 0) / overlapDays;
  const meanB = alignedB.reduce((sum, y) => sum + y, 0) / overlapDays;

  let cov = 0;
  let varA = 0;
  let varB = 0;

  for (let i = 0; i < overlapDays; i++) {
    const da = alignedA[i] - meanA;
    const db = alignedB[i] - meanB;
    cov += da * db;
    varA += da * da;
    varB += db * db;
  }

  const denominator = Math.sqrt(varA * varB);
  if (denominator <= 1e-15 || !Number.isFinite(denominator)) {
    return {
      pearson_r: null,
      overlap_days: overlapDays,
      strength: 'INSUFFICIENT',
    };
  }

  const rawR = cov / denominator;
  const clamped = Math.max(-1, Math.min(1, rawR));
  const rounded = Math.round(clamped * 10000) / 10000;

  return {
    pearson_r: rounded,
    overlap_days: overlapDays,
    strength: classifyCorrelation(rounded, overlapDays, minOverlapDays),
  };
}

export function computePearsonCorrelation(
  seriesA: FxSeriesPoint[],
  seriesB: FxSeriesPoint[],
  minOverlapDays = DEFAULT_MIN_OVERLAP_DAYS
): {
  pearson_r: number | null;
  overlap_days: number;
  strength: CorrelationStrength;
} {
  return computePearsonFromReturns(
    computeDailyReturns(seriesA),
    computeDailyReturns(seriesB),
    minOverlapDays
  );
}

export function buildCorrelationAnalysis(
  baseCurrency: string,
  seriesByCurrency: Record<string, FxSeriesPoint[]>,
  minOverlapDays = DEFAULT_MIN_OVERLAP_DAYS
): {
  pairs: CorrelationPair[];
  matrix: CorrelationMatrixCell[];
} {
  const base = baseCurrency.toUpperCase();
  const currencies = Object.keys(seriesByCurrency)
    .map((c) => c.toUpperCase())
    .sort();

  const returnsByCurrency = new Map<string, Map<string, number>>();
  for (const code of currencies) {
    returnsByCurrency.set(code, computeDailyReturns(seriesByCurrency[code] ?? []));
  }

  const baseReturns = returnsByCurrency.get(base) ?? new Map<string, number>();

  const pairs: CorrelationPair[] = currencies
    .filter((code) => code !== base)
    .map((code) => {
      const targetReturns = returnsByCurrency.get(code) ?? new Map<string, number>();
      const result = computePearsonFromReturns(
        baseReturns,
        targetReturns,
        minOverlapDays
      );
      return {
        currency: code,
        pearson_r: result.pearson_r,
        overlap_days: result.overlap_days,
        strength: result.strength,
      };
    })
    .sort((a, b) => {
      if (a.pearson_r === null && b.pearson_r === null) {
        return a.currency.localeCompare(b.currency);
      }
      if (a.pearson_r === null) return 1;
      if (b.pearson_r === null) return -1;
      return Math.abs(b.pearson_r) - Math.abs(a.pearson_r);
    });

  const matrix: CorrelationMatrixCell[] = [];
  for (const a of currencies) {
    const retA = returnsByCurrency.get(a) ?? new Map<string, number>();
    for (const b of currencies) {
      if (a === b) {
        const overlap = retA.size;
        matrix.push({
          a,
          b,
          pearson_r: overlap >= minOverlapDays ? 1 : null,
          overlap_days: overlap,
        });
        continue;
      }
      const retB = returnsByCurrency.get(b) ?? new Map<string, number>();
      const res = computePearsonFromReturns(retA, retB, minOverlapDays);
      matrix.push({
        a,
        b,
        pearson_r: res.pearson_r,
        overlap_days: res.overlap_days,
      });
    }
  }

  return { pairs, matrix };
}
