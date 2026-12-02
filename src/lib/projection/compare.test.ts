import { describe, expect, it } from 'vitest';
import type { CompareItem, Scenario } from '@/types';
import { buildSeries } from './index';
import { buildCompareNarrative, rankItems } from './narrative';

const mk = (symbol: string, drift: number, sigma: number): CompareItem => {
  const st = { years: 5, annualDriftLog: drift, annualVolatility: sigma, maxDrawdown: -0.3 };
  const end = (s: Scenario) => buildSeries(5000, st, s, 'year', 1).at(-1)!;
  return {
    symbol, name: `${symbol} Limited`, source: 'live', sigma, maxDrawdown: -0.3,
    series: buildSeries(5000, st, 'base', 'year', 1),
    scenariosEnd: { conservative: end('conservative'), base: end('base'), optimistic: end('optimistic'), bearish: end('bearish') },
  };
};

describe('compare', () => {
  const items = [mk('AAA.NS', 0.05, 0.2), mk('BBB.NS', 0.2, 0.3)];
  it('ranks by ending value in the chosen scenario', () => {
    expect(rankItems(items, 'base').map((i) => i.symbol)).toEqual(['BBB.NS', 'AAA.NS']);
  });
  it('narrative mentions both stocks and avoids advice words', () => {
    const t = buildCompareNarrative({ items, scenario: 'base', amount: 5000, horizon: '1 year', limitedHistory: false });
    expect(t).toContain('AAA.NS');
    expect(t).toContain('BBB.NS');
    expect(t).not.toMatch(/\b(buy|sell|guaranteed)\b/i);
  });
});
