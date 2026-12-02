import type { DataSource } from '@/types';

interface Entry {
  value: unknown;
  expires: number;
  fetchedAt: number;
}
const store = new Map<string, Entry>();

export const TTL = {
  quote: 15 * 60_000,
  history: 6 * 3600_000,
  news: 30 * 60_000,
  summary: 60 * 60_000,
  default: 30 * 60_000,
};

export interface Cached<T> {
  value: T;
  source: Extract<DataSource, 'live' | 'cache' | 'stale'>;
  fetchedAt: string;
}

/** fresh cache -> live fetch -> stale cache (on error) -> throws */
export async function getOrSet<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
  now: () => number = Date.now,
): Promise<Cached<T>> {
  const hit = store.get(key);
  if (hit && hit.expires > now()) {
    return { value: hit.value as T, source: 'cache', fetchedAt: new Date(hit.fetchedAt).toISOString() };
  }
  try {
    const value = await fetcher();
    const t = now();
    store.set(key, { value, expires: t + ttlMs, fetchedAt: t });
    return { value, source: 'live', fetchedAt: new Date(t).toISOString() };
  } catch (err) {
    if (hit) {
      return { value: hit.value as T, source: 'stale', fetchedAt: new Date(hit.fetchedAt).toISOString() };
    }
    throw err;
  }
}

export const clearCache = () => store.clear();
