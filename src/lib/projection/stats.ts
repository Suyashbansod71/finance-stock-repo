import type { HistoryStats } from '@/types';
import { MIN_HISTORY_DAYS, TRADING_DAYS } from './config';

/** Compute history statistics from chronological daily (adjusted) closes. */
export function computeHistoryStats(closes: number[]): HistoryStats | null {
  const p = closes.filter((c) => Number.isFinite(c) && c > 0);
  if (p.length < 30) return null;

  const r: number[] = [];
  for (let i = 1; i < p.length; i++) r.push(Math.log(p[i] / p[i - 1]));
  const mean = r.reduce((a, b) => a + b, 0) / r.length;
  const variance = r.reduce((a, b) => a + (b - mean) ** 2, 0) / (r.length - 1);
  const s = Math.sqrt(variance);

  const years = (p.length - 1) / TRADING_DAYS;
  const cagr = Math.pow(p[p.length - 1] / p[0], 1 / years) - 1;

  let peak = p[0];
  let maxDD = 0;
  for (const x of p) {
    peak = Math.max(peak, x);
    maxDD = Math.min(maxDD, x / peak - 1);
  }

  let vs200: number | null = null;
  if (p.length >= 200) {
    const last200 = p.slice(-200);
    const avg = last200.reduce((a, b) => a + b, 0) / 200;
    vs200 = p[p.length - 1] / avg - 1;
  }

  return {
    years: +years.toFixed(2),
    cagrPct: +(cagr * 100).toFixed(1),
    annualDriftLog: mean * TRADING_DAYS,
    annualVolatility: s * Math.sqrt(TRADING_DAYS),
    maxDrawdown: maxDD,
    lastClose: p[p.length - 1],
    vs200dma: vs200,
  };
}

export const hasLimitedHistory = (days: number) => days < MIN_HISTORY_DAYS;
export const isLimited = (years: number) => years * TRADING_DAYS < MIN_HISTORY_DAYS;
