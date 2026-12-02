import { describe, expect, it } from 'vitest';
import { adjustParams, buildPortfolioSeries, buildSeries, projectValue, valueAt, Z } from './index';
import { computeHistoryStats } from './stats';
import type { Scenario } from '@/types';

const stats = { years: 5, annualDriftLog: 0.13, annualVolatility: 0.24, maxDrawdown: -0.31 };
const SC: Scenario[] = ['bearish', 'conservative', 'base', 'optimistic'];

describe('projectValue', () => {
  it('returns P0 at t=0', () => expect(projectValue(1000, 0.1, 0.3, 0, 1.2)).toBe(1000));
  it('z=0, sigma=0 gives P0*e^(mu t)', () => expect(projectValue(1000, 0.1, 0, 2, 0)).toBeCloseTo(1000 * Math.exp(0.2), 6));
});

describe('scenarios', () => {
  it('are ordered bearish <= conservative <= base <= optimistic at every t', () => {
    const series = SC.map((s) => buildSeries(25000, stats, s, 'week', 52));
    for (let i = 0; i < 52; i++) {
      for (let k = 0; k < 3; k++) expect(series[k][i].projected).toBeLessThanOrEqual(series[k + 1][i].projected + 1e-9);
    }
  });
  it('are always positive, even with extreme volatility', () => {
    const wild = { ...stats, annualVolatility: 1.5, maxDrawdown: -0.9 };
    for (const s of SC) for (const p of buildSeries(1000, wild, s, 'week', 52)) expect(p.projected).toBeGreaterThan(0);
  });
  it('week(52), month(12) and year agree at t=1', () => {
    const w = buildSeries(10000, stats, 'base', 'week', 52).at(-1)!.projected;
    const m = buildSeries(10000, stats, 'base', 'month', 12).at(-1)!.projected;
    const y = buildSeries(10000, stats, 'base', 'year', 1)[0].projected;
    expect(w).toBeCloseTo(y, 6);
    expect(m).toBeCloseTo(y, 6);
  });
  it('multi-year compounds: base value at year 5 exceeds year 1', () => {
    const y = buildSeries(1000, stats, 'base', 'year', 5);
    expect(y[4].projected).toBeGreaterThan(y[0].projected);
  });
  it('series lengths', () => {
    expect(buildSeries(1, stats, 'base', 'week', 52)).toHaveLength(52);
    expect(buildSeries(1, stats, 'base', 'month', 12)).toHaveLength(12);
    expect(buildSeries(1, stats, 'base', 'year', 5)).toHaveLength(5);
  });
  it('bearish dips in the stress window then recovers', () => {
    const noShock = projectValue(1000, adjustParams(stats).mu, adjustParams(stats).sigma, 14 / 52, Z.bearish);
    expect(valueAt(1000, stats, 'bearish', 14 / 52)).toBeLessThan(noShock);
    const t1 = adjustParams(stats);
    expect(valueAt(1000, stats, 'bearish', 1)).toBeCloseTo(projectValue(1000, t1.mu, t1.sigma, 1, Z.bearish), 6);
  });
});

describe('adjustParams', () => {
  it('clamps drift and caps sentiment nudge', () => {
    const hot = adjustParams({ ...stats, annualDriftLog: 1.5, years: 20 });
    expect(hot.mu).toBeCloseTo(Math.log(1.25), 6);
    expect(adjustParams(stats, 1).mu - adjustParams(stats, 0).mu).toBeCloseTo(0.03, 6);
    expect(adjustParams(stats, -1).sigma).toBeCloseTo(0.24 * 1.15, 6);
  });
  it('shrinks short histories toward the prior', () => {
    const p = adjustParams({ ...stats, years: 1, annualDriftLog: 0.25 });
    expect(p.shrinkWeight).toBeCloseTo(0.1);
    expect(p.mu).toBeLessThan(0.25);
  });
});

describe('portfolio', () => {
  it('splits money by weight and keeps principal', () => {
    const h = [{ weight: 1, stats, sentiment: 0 }, { weight: 3, stats, sentiment: 0 }];
    const p = buildPortfolioSeries(40000, h, 'base', 'year', 1)[0];
    expect(p.principal).toBe(40000);
    expect(p.projected).toBeCloseTo(buildSeries(40000, stats, 'base', 'year', 1)[0].projected, 6);
  });
});

describe('computeHistoryStats', () => {
  it('computes drift/vol/drawdown from closes', () => {
    const closes = Array.from({ length: 300 }, (_, i) => 100 * Math.exp(0.0005 * i) * (i === 150 ? 0.8 : 1));
    const s = computeHistoryStats(closes)!;
    expect(s.maxDrawdown).toBeLessThan(-0.15);
    expect(s.annualVolatility).toBeGreaterThan(0);
    expect(s.lastClose).toBeCloseTo(closes[299]);
    expect(computeHistoryStats([1, 2, 3])).toBeNull();
  });
});
