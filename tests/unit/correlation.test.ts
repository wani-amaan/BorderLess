import { describe, expect, it } from 'vitest';
import {
  buildCorrelationAnalysis,
  computeDailyReturns,
  computePearsonCorrelation,
} from '@/lib/math/correlation';
import type { FxSeriesPoint } from '@/lib/schemas';

function makeSeries(rates: number[], startDay = 1): FxSeriesPoint[] {
  return rates.map((r, idx) => ({
    date: `2026-01-${String(startDay + idx).padStart(2, '0')}`,
    rate: String(r),
  }));
}

describe('Pearson daily-return correlation engine', () => {
  it('computes +1 and -1 on aligned daily returns', () => {
    const baseRates = [
      100, 102, 101, 104, 103, 106, 108, 105, 107, 110,
      109, 112, 114, 111, 115, 118, 116, 120,
    ];
    // Scaled copy has identical daily percentage returns -> +1.0
    const posRates = baseRates.map((r) => Number((r * 1.5).toFixed(6)));

    // Construct exact inverse daily returns for each step
    const negRates: number[] = [100];
    for (let i = 1; i < baseRates.length; i++) {
      const ret = (baseRates[i] - baseRates[i - 1]) / baseRates[i - 1];
      negRates.push(negRates[i - 1] * (1 - ret));
    }

    const pos = computePearsonCorrelation(
      makeSeries(baseRates),
      makeSeries(posRates)
    );
    expect(pos.overlap_days).toBe(17);
    expect(pos.pearson_r).toBe(1);
    expect(pos.strength).toBe('STRONG_POS');

    const neg = computePearsonCorrelation(
      makeSeries(baseRates),
      makeSeries(negRates)
    );
    expect(neg.overlap_days).toBe(17);
    expect(neg.pearson_r).toBe(-1);
    expect(neg.strength).toBe('STRONG_NEG');
  });

  it('enforces minimum overlap threshold (15 trading days)', () => {
    // 15 price points produce 14 daily returns -> INSUFFICIENT
    const shortA = makeSeries([
      100, 101, 102, 101, 103, 104, 102, 105, 106, 104, 107, 108, 109, 110, 111,
    ]);
    const shortB = makeSeries([
      200, 202, 204, 202, 206, 208, 204, 210, 212, 208, 214, 216, 218, 220, 222,
    ]);

    const res = computePearsonCorrelation(shortA, shortB, 15);
    expect(res.overlap_days).toBe(14);
    expect(res.pearson_r).toBeNull();
    expect(res.strength).toBe('INSUFFICIENT');
  });

  it('aligns strictly by overlapping dates and avoids NaN on flat pegs', () => {
    const a = makeSeries([
      100, 102, 101, 103, 105, 104, 106, 108, 107, 109,
      111, 110, 112, 114, 113, 115, 117,
    ], 1);
    const shifted = makeSeries([
      100, 102, 101, 103, 105, 104, 106, 108, 107, 109,
      111, 110, 112, 114, 113, 115, 117,
    ], 10);

    // Only days 11..17 overlap (7 return days < 15)
    const misaligned = computePearsonCorrelation(a, shifted, 15);
    expect(misaligned.overlap_days).toBe(7);
    expect(misaligned.pearson_r).toBeNull();

    // Flat peg (zero variance) returns null instead of NaN
    const flatPeg = makeSeries(Array(18).fill(3.6725), 1);
    const pegRes = computePearsonCorrelation(a, flatPeg, 15);
    expect(pegRes.pearson_r).toBeNull();
    expect(pegRes.strength).toBe('INSUFFICIENT');
  });

  it('builds a symmetric correlation matrix and deduplicates dates', () => {
    const returns = computeDailyReturns([
      { date: '2026-01-01', rate: '100' },
      { date: '2026-01-02', rate: '110' },
      { date: '2026-01-02', rate: '105' },
    ]);
    expect(returns.size).toBe(1);
    expect(returns.get('2026-01-02')).toBeCloseTo(0.05, 6);

    const eur = makeSeries([
      100, 101, 103, 102, 104, 106, 105, 107, 108, 106,
      109, 111, 110, 112, 114, 113, 115,
    ]);
    const gbp = makeSeries([
      80, 80.8, 82.4, 81.6, 83.2, 84.8, 84, 85.6, 86.4, 84.8,
      87.2, 88.8, 88, 89.6, 91.2, 90.4, 92,
    ]);
    const jpy = makeSeries([
      150, 149, 151, 152, 150, 148, 149, 147, 148, 150,
      149, 147, 148, 146, 145, 147, 146,
    ]);

    const analysis = buildCorrelationAnalysis('EUR', { EUR: eur, GBP: gbp, JPY: jpy }, 15);
    expect(analysis.pairs).toHaveLength(2);
    expect(analysis.pairs[0].currency).toBe('GBP');
    expect(analysis.pairs[0].pearson_r).toBe(1);

    const eurGbp = analysis.matrix.find((c) => c.a === 'EUR' && c.b === 'GBP');
    const gbpEur = analysis.matrix.find((c) => c.a === 'GBP' && c.b === 'EUR');
    const eurEur = analysis.matrix.find((c) => c.a === 'EUR' && c.b === 'EUR');
    expect(eurGbp?.pearson_r).toBe(gbpEur?.pearson_r);
    expect(eurEur?.pearson_r).toBe(1);
  });
});
