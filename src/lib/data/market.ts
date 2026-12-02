import type { MarketBoard, MarketRow } from '@/types';
import { baseOf } from '../symbols';
import { loadMock, mockSymbols } from './mockLoader';

/** Large, well-known NSE companies used for the home-page lists. */
export const UNIVERSE = [
  'RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN', 'ITC', 'BHARTIARTL', 'WIPRO', 'TATAMOTORS',
  'LT', 'HINDUNILVR', 'KOTAKBANK', 'AXISBANK', 'MARUTI', 'SUNPHARMA', 'ASIANPAINT', 'BAJFINANCE', 'TITAN', 'NTPC',
].map((s) => `${s}.NS`);

export function reasonFor(r: { trend: number | null; rangePos: number | null; changePct: number }): string {
  const bits: string[] = [];
  if (r.trend != null) bits.push(r.trend >= 0 ? 'Price is above its 1-year average' : 'Price is below its 1-year average');
  if (r.rangePos != null) bits.push(r.rangePos > 0.66 ? 'near its yearly high' : r.rangePos < 0.33 ? 'near its yearly low' : 'mid-range for the year');
  return bits.length ? bits.join(', ') : r.changePct >= 0 ? 'Up today' : 'Down today';
}

export function buildBoard(rows: Omit<MarketRow, 'reason'>[]): MarketBoard {
  const all: MarketRow[] = rows.map((r) => ({ ...r, reason: reasonFor(r) }));
  const byCap = [...all].sort((a, b) => (b.marketCapInr ?? 0) - (a.marketCapInr ?? 0));
  const doingWell = all
    .filter((r) => r.trend != null && r.trend > 0.02 && (r.rangePos ?? 0) > 0.5)
    .sort((a, b) => (b.trend ?? 0) - (a.trend ?? 0));
  const careful = all
    .filter((r) => r.trend != null && r.trend < 0 && (r.rangePos ?? 1) < 0.5)
    .sort((a, b) => (a.trend ?? 0) - (b.trend ?? 0));
  const byDay = [...all].sort((a, b) => b.changePct - a.changePct);
  return {
    ticker: byCap.slice(0, 14),
    popular: byCap.slice(0, 8),
    doingWell: doingWell.slice(0, 8),
    careful: careful.slice(0, 8),
    gainers: byDay.filter((r) => r.changePct > 0).slice(0, 5),
    losers: byDay.filter((r) => r.changePct < 0).reverse().slice(0, 5),
  };
}

export function mockRows(): Omit<MarketRow, 'reason'>[] {
  return mockSymbols().flatMap((s) => {
    const m = loadMock(`${s}.NS`);
    if (!m) return [];
    const { quote: q, stats } = m;
    const rangePos = q.week52High && q.week52Low && q.week52High > q.week52Low ? (q.price - q.week52Low) / (q.week52High - q.week52Low) : null;
    return [{ symbol: q.symbol, name: q.name.replace(/ Limited$/, ''), price: q.price, changePct: q.changePct, marketCapInr: q.marketCapInr, trend: stats.vs200dma ?? null, rangePos }];
  });
}

export const rowSymbol = (r: MarketRow) => baseOf(r.symbol);
