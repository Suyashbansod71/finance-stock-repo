import { MOCK_DATA } from '@/data/mock';
import type { HistoryStats, NewsItem, SearchHit, StockQuote, StockSummary } from '@/types';
import { baseOf, exchangeOf } from '../symbols';

interface MockFile {
  quote: Omit<StockQuote, 'meta'>;
  stats: HistoryStats;
  news: NewsItem[];
  summary: Omit<StockSummary, 'meta'>;
}

export function loadMock(symbol: string): MockFile | null {
  const f = MOCK_DATA[baseOf(symbol)] as MockFile | undefined;
  if (!f) return null;
  return { ...f, quote: { ...f.quote, symbol, exchange: exchangeOf(symbol) } };
}

export function searchMock(q: string): SearchHit[] {
  const needle = q.trim().toLowerCase();
  if (needle.length < 2) return [];
  return Object.values(MOCK_DATA as Record<string, MockFile>)
    .filter((f) => f.quote.name.toLowerCase().includes(needle) || f.quote.symbol.toLowerCase().includes(needle))
    .map((f) => ({ symbol: f.quote.symbol, name: f.quote.name, exchange: 'NSE' as const }));
}

export const POPULAR = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY'];
export const mockSymbols = () => Object.keys(MOCK_DATA);
