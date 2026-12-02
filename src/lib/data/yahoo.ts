// The ONLY module that touches yahoo-finance2 (v4: `new YahooFinance()`).
import YahooFinance from 'yahoo-finance2';
import type { Exchange, HistoryStats, MarketRow, SearchHit, StockQuote } from '@/types';
import { computeHistoryStats } from '../projection/stats';
import { exchangeOf } from '../symbols';

const yf = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

type Raw = Record<string, unknown>;
const titleCase = (t: string) =>
  t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s&-])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : t;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export async function searchSymbols(q: string): Promise<SearchHit[]> {
  const res = (await yf.search(q, { quotesCount: 12, newsCount: 0 })) as unknown as { quotes: Raw[] };
  const hits: SearchHit[] = [];
  for (const r of res.quotes ?? []) {
    const symbol = r.symbol as string | undefined;
    const exch = r.exchange as string | undefined;
    if (!symbol || (exch !== 'NSI' && exch !== 'BSE')) continue;
    if (!/\.(NS|BO)$/.test(symbol)) continue;
    hits.push({
      symbol,
      name: ((r.longname ?? r.shortname ?? symbol) as string),
      exchange: (exch === 'NSI' ? 'NSE' : 'BSE') as Exchange,
    });
  }
  return hits.slice(0, 8);
}

export async function fetchQuote(symbol: string): Promise<Omit<StockQuote, 'meta'>> {
  const q = (await yf.quote(symbol)) as unknown as Raw;
  if (!q || q.regularMarketPrice == null) throw new Error('not_found');
  if (q.currency && q.currency !== 'INR') throw new Error('unsupported_currency');

  let sector: string | null = null;
  let industry: string | null = null;
  try {
    const s = (await yf.quoteSummary(symbol, { modules: ['assetProfile'] })) as unknown as {
      assetProfile?: Raw;
    };
    sector = (s.assetProfile?.sector as string) ?? null;
    industry = (s.assetProfile?.industry as string) ?? null;
  } catch {
    /* optional */
  }

  return {
    symbol,
    name: ((q.longName ?? q.shortName ?? symbol) as string),
    exchange: exchangeOf(symbol),
    currency: 'INR',
    price: q.regularMarketPrice as number,
    changePct: num(q.regularMarketChangePercent) ?? 0,
    marketCapInr: num(q.marketCap),
    peRatio: num(q.trailingPE),
    week52High: num(q.fiftyTwoWeekHigh),
    week52Low: num(q.fiftyTwoWeekLow),
    sector,
    industry,
  };
}

export async function fetchHistoryStats(symbol: string): Promise<HistoryStats> {
  const period2 = new Date();
  const period1 = new Date(period2.getTime() - 5 * 365.25 * 86400_000);
  const res = (await yf.chart(symbol, { period1, period2, interval: '1d' })) as unknown as {
    quotes: { close?: number | null; adjclose?: number | null }[];
  };
  const closes = (res.quotes ?? [])
    .map((x) => x.adjclose ?? x.close)
    .filter((c): c is number => typeof c === 'number');
  const stats = computeHistoryStats(closes);
  if (!stats) throw new Error('insufficient_history');
  return stats;
}

/** One batched call for many symbols (home-page lists + live ticker). */
export async function fetchMarketRows(symbols: string[]): Promise<Omit<MarketRow, 'reason'>[]> {
  const res = (await yf.quote(symbols, {}, { validateResult: false })) as unknown as Raw[];
  const rows: Omit<MarketRow, 'reason'>[] = [];
  for (const q of res ?? []) {
    const price = num(q.regularMarketPrice);
    if (price == null || (q.currency && q.currency !== 'INR')) continue;
    const hi = num(q.fiftyTwoWeekHigh);
    const lo = num(q.fiftyTwoWeekLow);
    const dma = num(q.twoHundredDayAverage);
    rows.push({
      symbol: q.symbol as string,
      name: titleCase(((q.shortName ?? q.longName ?? q.symbol) as string).replace(/ (Limited|Ltd\.?)$/i, '')),
      price,
      changePct: num(q.regularMarketChangePercent) ?? 0,
      marketCapInr: num(q.marketCap),
      trend: dma ? price / dma - 1 : null,
      rangePos: hi != null && lo != null && hi > lo ? (price - lo) / (hi - lo) : null,
    });
  }
  if (rows.length < 5) throw new Error('too_few_quotes');
  return rows;
}
