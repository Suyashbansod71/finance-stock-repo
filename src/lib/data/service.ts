import type { DataSource, MarketBoard, HistoryStats, Meta, NewsItem, SearchHit, StockQuote, StockSummary } from '@/types';
import { geminiSummary } from '../ai/gemini';
import { ruleBasedSummary } from '../ai/ruleBasedSummary';
import { getOrSet, TTL } from '../cache';
import { fetchNews } from './news';
import { loadMock, searchMock } from './mockLoader';
import { buildBoard, mockRows, UNIVERSE } from './market';
import { fetchHistoryStats, fetchMarketRows, fetchQuote, searchSymbols } from './yahoo';

export interface Result<T> {
  data: T;
  meta: Meta;
}

export class NotFoundError extends Error {}

const forceMock = () => process.env.USE_MOCK_DATA === 'true';
const withTimeout = <T,>(p: Promise<T>, ms = 9000): Promise<T> =>
  Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

const nowMeta = (source: DataSource): Meta => ({ source, fetchedAt: new Date().toISOString() });

/** cache -> live -> stale -> mock -> throw NotFoundError */
async function chain<T>(
  key: string,
  ttl: number,
  live: () => Promise<T>,
  mock: () => T | null,
): Promise<Result<T>> {
  if (!forceMock()) {
    try {
      const r = await getOrSet(key, ttl, () => withTimeout(live()));
      return { data: r.value, meta: { source: r.source, fetchedAt: r.fetchedAt } };
    } catch {
      /* fall through to mock */
    }
  }
  const m = mock();
  if (m == null) throw new NotFoundError('No data available for this symbol right now.');
  return { data: m, meta: nowMeta('mock') };
}

export async function getQuote(symbol: string): Promise<Result<StockQuote>> {
  const r = await chain<Omit<StockQuote, 'meta'>>(`quote:${symbol}`, TTL.quote, () => fetchQuote(symbol), () => loadMock(symbol)?.quote ?? null);
  return { data: { ...r.data, meta: r.meta }, meta: r.meta };
}

export function getStats(symbol: string): Promise<Result<HistoryStats>> {
  return chain(`history:${symbol}`, TTL.history, () => fetchHistoryStats(symbol), () => loadMock(symbol)?.stats ?? null);
}

export async function getNews(symbol: string): Promise<Result<NewsItem[]>> {
  const name = (await getQuote(symbol)).data.name;
  return chain(`news:${symbol}`, TTL.news, () => fetchNews(name), () => loadMock(symbol)?.news ?? null);
}

async function optional<T>(p: Promise<Result<T>>): Promise<Result<T> | null> {
  try {
    return await p;
  } catch {
    return null;
  }
}

export async function getSummary(symbol: string, opts: { ai?: boolean } = {}): Promise<Result<StockSummary>> {
  const ai = opts.ai !== false && !forceMock() && !!process.env.GEMINI_API_KEY;
  const q = await getQuote(symbol);
  const [stats, news] = await Promise.all([optional(getStats(symbol)), optional(getNews(symbol))]);
  const isMock = q.meta.source === 'mock';

  const build = async (): Promise<Omit<StockSummary, 'meta'>> => {
    const rules = ruleBasedSummary(q.data, stats?.data ?? null, news?.data ?? []);
    if (!ai) return rules;
    const g = await geminiSummary(q.data, stats?.data ?? null, news?.data ?? []);
    return g ? { ...g, generatedBy: 'gemini' } : rules;
  };

  if (isMock) {
    const m = loadMock(symbol)?.summary;
    return { data: { ...(m ?? (await build())), meta: nowMeta('mock') }, meta: nowMeta('mock') };
  }
  const r = await getOrSet(`summary:${ai ? 'ai' : 'rules'}:${symbol}`, TTL.summary, async () => {
    const s = await build();
    return s;
  });
  const meta: Meta = { source: r.source, fetchedAt: r.fetchedAt };
  return { data: { ...r.value, meta }, meta };
}

export async function search(q: string): Promise<Result<SearchHit[]>> {
  if (!forceMock()) {
    try {
      const r = await getOrSet(`search:${q.toLowerCase()}`, TTL.default, () => searchSymbols(q));
      if (r.value.length) return { data: r.value, meta: { source: r.source, fetchedAt: r.fetchedAt } };
    } catch {
      /* fall back */
    }
  }
  return { data: searchMock(q), meta: nowMeta('mock') };
}

export async function getMarket(): Promise<Result<MarketBoard>> {
  if (!forceMock()) {
    try {
      const r = await getOrSet('market', 60_000, async () => buildBoard(await withTimeout(fetchMarketRows(UNIVERSE))));
      return { data: r.value, meta: { source: r.source, fetchedAt: r.fetchedAt } };
    } catch {
      /* fall back to samples */
    }
  }
  return { data: buildBoard(mockRows()), meta: nowMeta('mock') };
}
