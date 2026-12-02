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
class GeminiFailed extends Error {}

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

  const rules = () => ruleBasedSummary(q.data, stats?.data ?? null, news?.data ?? []);
  const build = async (): Promise<Omit<StockSummary, 'meta'>> => {
    if (!ai) return rules();
    const g = await geminiSummary(q.data, stats?.data ?? null, news?.data ?? []);
    if (!g) throw new GeminiFailed();
    return { ...g, generatedBy: 'gemini' };
  };

  if (isMock) {
    const m = loadMock(symbol)?.summary;
    return { data: { ...(m ?? rules()), meta: nowMeta('mock') }, meta: nowMeta('mock') };
  }
  // A failed Gemini call is not cached, so the next request retries it (a stale AI summary is reused if present).
  let r;
  try {
    r = await getOrSet(`summary:${ai ? 'ai' : 'rules'}:${symbol}`, TTL.summary, build);
  } catch (e) {
    if (!(e instanceof GeminiFailed)) throw e;
    const fetchedAt = new Date().toISOString();
    r = { value: rules(), source: 'live' as const, fetchedAt };
  }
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
