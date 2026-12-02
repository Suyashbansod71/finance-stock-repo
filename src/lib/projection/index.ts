import type { HistoryStats, ProjectionPoint, Scenario, TimeUnit } from '@/types';
import {
  BEAR_SHOCK_MAX,
  BEAR_SHOCK_MIN,
  BEAR_WINDOW_END_WEEK,
  BEAR_WINDOW_START_WEEK,
  MAX_ANNUAL,
  MIN_ANNUAL,
  PRIOR_ANNUAL_RETURN,
  SENTIMENT_DRIFT,
  SENTIMENT_VOL,
  SHRINK_FULL_WEIGHT_YEARS,
  Z,
} from './config';

export { Z };
export type { Scenario };

export type StockStats = Pick<HistoryStats, 'years' | 'annualDriftLog' | 'annualVolatility' | 'maxDrawdown'>;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function projectValue(p0: number, mu: number, sigma: number, t: number, z: number) {
  return p0 * Math.exp((mu - 0.5 * sigma ** 2) * t + z * sigma * Math.sqrt(t));
}

/** 5.2 + 5.3: shrink toward a prior, then apply a small capped sentiment nudge. */
export function adjustParams(stats: StockStats, sentiment = 0) {
  const s = clamp(sentiment, -1, 1);
  const muPrior = Math.log(1 + PRIOR_ANNUAL_RETURN);
  const w = Math.min(1, Math.max(0, stats.years / SHRINK_FULL_WEIGHT_YEARS));
  const shrunk = clamp(
    w * stats.annualDriftLog + (1 - w) * muPrior,
    Math.log(1 + MIN_ANNUAL),
    Math.log(1 + MAX_ANNUAL),
  );
  return {
    mu: shrunk + s * SENTIMENT_DRIFT,
    sigma: stats.annualVolatility * (1 + SENTIMENT_VOL * Math.max(0, -s)),
    shrinkWeight: w,
  };
}

export const bearShock = (maxDrawdown: number) =>
  Math.min(BEAR_SHOCK_MAX, Math.max(BEAR_SHOCK_MIN, 0.5 * Math.abs(maxDrawdown)));

/** Triangular 0 -> 1 -> 0 over the stress window (t in years). */
export function bump(t: number) {
  const wk = t * 52;
  const a = BEAR_WINDOW_START_WEEK;
  const b = BEAR_WINDOW_END_WEEK;
  if (wk <= a || wk >= b) return 0;
  const mid = (a + b) / 2;
  return wk <= mid ? (wk - a) / (mid - a) : (b - wk) / (b - mid);
}

export function valueAt(p0: number, stats: StockStats, scenario: Scenario, t: number, sentiment = 0) {
  const { mu, sigma } = adjustParams(stats, sentiment);
  let v = projectValue(p0, mu, sigma, t, Z[scenario]);
  if (scenario === 'bearish') v *= 1 - bearShock(stats.maxDrawdown) * bump(t);
  return Math.max(v, 0.01 * p0); // never <= 0
}

export function horizonLabel(unit: TimeUnit, count: number) {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

function timeline(unit: TimeUnit, count: number): { label: string; t: number }[] {
  const per = unit === 'week' ? 52 : unit === 'month' ? 12 : 1;
  const name = unit === 'week' ? 'Week' : unit === 'month' ? 'Month' : 'Year';
  return Array.from({ length: count }, (_, i) => ({ label: `${name} ${i + 1}`, t: (i + 1) / per }));
}

const point = (label: string, t: number, principal: number, projected: number): ProjectionPoint => ({
  label,
  t,
  principal,
  projected,
  changeAbs: projected - principal,
  changePct: (projected / principal - 1) * 100,
});

export function buildSeries(
  p0: number,
  stats: StockStats,
  scenario: Scenario,
  unit: TimeUnit,
  count: number,
  sentiment = 0,
): ProjectionPoint[] {
  return timeline(unit, count).map(({ label, t }) =>
    point(label, t, p0, valueAt(p0, stats, scenario, t, sentiment)),
  );
}

export interface PortfolioHolding {
  weight: number;
  stats: StockStats;
  sentiment: number;
}

/** Independent stocks simply summed (known simplification). Weights are normalised. */
export function buildPortfolioSeries(
  amount: number,
  holdings: PortfolioHolding[],
  scenario: Scenario,
  unit: TimeUnit,
  count: number,
): ProjectionPoint[] {
  const total = holdings.reduce((a, h) => a + h.weight, 0) || 1;
  return timeline(unit, count).map(({ label, t }) => {
    const projected = holdings.reduce(
      (sum, h) => sum + valueAt((amount * h.weight) / total, h.stats, scenario, t, h.sentiment),
      0,
    );
    return point(label, t, amount, projected);
  });
}
