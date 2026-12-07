import { describe, expect, it } from 'vitest';
import {
  computeCrossRate,
  computeHistoryStats,
  computeInverseRate,
  convertAmount,
} from '@/lib/math/fx';

describe('FX decimal math engine', () => {
  it('converts amounts without IEEE-754 floating-point drift', () => {
    expect(convertAmount('0.1', '0.2', 4)).toBe('0.0200');
    expect(convertAmount('100.125', '83.4567', 4)).toBe('8356.1021');
    expect(convertAmount('0', '84.50', 2)).toBe('0.00');
  });

  it('rejects invalid, negative, or zero rates', () => {
    expect(() => convertAmount('-5', '83.5')).toThrow();
    expect(() => convertAmount('100', '0')).toThrow();
    expect(() => convertAmount('abc', '83.5')).toThrow();
  });

  it('computes exact cross-rates and identity rates', () => {
    expect(computeCrossRate('1', '83.5')).toBe('83.5');
    expect(computeCrossRate('0.92', '0.92')).toBe('1');
    expect(computeCrossRate('0.92', '83.5', 6)).toBe('90.76087');
  });

  it('computes inverse rates accurately', () => {
    expect(computeInverseRate('1')).toBe('1');
    expect(computeInverseRate('2')).toBe('0.5');
    expect(computeInverseRate('80', 6)).toBe('0.0125');
    expect(() => computeInverseRate('0')).toThrow();
  });

  it('computes history stats (change %, high, low, daily-return volatility)', () => {
    expect(computeHistoryStats([])).toBeNull();

    const stats = computeHistoryStats([
      { date: '2026-01-03', rate: '110' },
      { date: '2026-01-01', rate: '100' },
      { date: '2026-01-02', rate: '120' },
      { date: '2026-01-04', rate: '121' },
    ]);

    expect(stats).not.toBeNull();
    expect(stats?.change_pct).toBe('21.00');
    expect(stats?.high).toBe('121');
    expect(stats?.low).toBe('100');
    expect(Number(stats?.volatility_pct)).toBeGreaterThan(0);
  });
});
