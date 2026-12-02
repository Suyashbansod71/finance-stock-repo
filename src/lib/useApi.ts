'use client';
import { useCallback, useEffect, useState } from 'react';
import type { ApiErr, ApiOk } from '@/types';

export type ApiState<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ok'; res: ApiOk<T> };
type Settled<T> = { key: string; state: Exclude<ApiState<T>, { status: 'loading' }> };

export function useApi<T>(url: string | null) {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [n, setN] = useState(0);
  const key = `${url}#${n}`;
  useEffect(() => {
    if (!url) return;
    const ctl = new AbortController();
    fetch(url, { signal: ctl.signal })
      .then(async (r) => {
        const j = (await r.json()) as ApiOk<T> | ApiErr;
        setSettled({ key, state: 'error' in j ? { status: 'error', message: j.error.message } : { status: 'ok', res: j } });
      })
      .catch((e) => {
        if (e?.name !== 'AbortError')
          setSettled({ key, state: { status: 'error', message: "Couldn't reach the app server. Check your connection." } });
      });
    return () => ctl.abort();
  }, [url, key]);
  const retry = useCallback(() => setN((x) => x + 1), []);
  const state: ApiState<T> = settled && settled.key === key ? settled.state : { status: 'loading' };
  return { state, retry };
}
