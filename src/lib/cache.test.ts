import { beforeEach, describe, expect, it } from 'vitest';
import { clearCache, getOrSet } from './cache';

beforeEach(() => clearCache());

describe('getOrSet', () => {
  it('fetches live then serves from cache', async () => {
    let n = 0;
    const f = async () => ++n;
    expect((await getOrSet('k', 1000, f)).source).toBe('live');
    const r = await getOrSet('k', 1000, f);
    expect(r.source).toBe('cache');
    expect(r.value).toBe(1);
  });
  it('serves stale value when refetch fails', async () => {
    let t = 0;
    await getOrSet('k', 10, async () => 'a', () => t);
    t = 100;
    const r = await getOrSet('k', 10, async () => { throw new Error('x'); }, () => t);
    expect(r).toMatchObject({ value: 'a', source: 'stale' });
  });
  it('throws when nothing cached and fetch fails', async () => {
    await expect(getOrSet('z', 10, async () => { throw new Error('x'); })).rejects.toThrow();
  });
});
