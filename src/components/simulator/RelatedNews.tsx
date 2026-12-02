'use client';
import { ArrowUpRight } from 'lucide-react';
import { timeAgo } from '@/lib/format';
import { baseOf } from '@/lib/symbols';
import { useApi } from '@/lib/useApi';
import type { NewsItem } from '@/types';
import { Skeleton } from '../ui';

function StockNews({ symbol, showName }: { symbol: string; showName: boolean }) {
  const { state } = useApi<NewsItem[]>(`/api/news/${symbol}`);
  if (state.status === 'loading') return <Skeleton className="h-16" />;
  if (state.status === 'error') return <p className="text-sm text-slate-600">Couldn’t load headlines for {baseOf(symbol)}.</p>;
  const items = state.res.data.slice(0, 4);
  return (
    <div>
      {showName && <h3 className="mb-1 text-sm font-semibold">{baseOf(symbol)}</h3>}
      {items.length === 0 ? <p className="text-sm text-slate-600">No recent headlines found.</p> : (
        <ul className="divide-y divide-slate-100">
          {items.map((n) => (
            <li key={n.link + n.title}>
              <a href={n.link} target="_blank" rel="noopener noreferrer" className="press block min-h-11 py-2.5">
                <span className="block text-sm font-medium">{n.title}</span>
                <span className="text-xs text-slate-600">{n.source} · {timeAgo(n.publishedAt)} <ArrowUpRight aria-hidden className="inline size-3" /></span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function RelatedNews({ symbols }: { symbols: string[] }) {
  return (
    <div className="mt-4 border-t border-slate-100 pt-3">
      <h3 className="mb-1 text-sm font-semibold text-slate-900">News behind the numbers</h3>
      <p className="mb-2 text-xs text-slate-600">Recent headlines about {symbols.length > 1 ? 'these stocks' : 'this stock'} — tap to read the original story.</p>
      <div className="space-y-3">
        {symbols.map((s) => <StockNews key={s} symbol={s} showName={symbols.length > 1} />)}
      </div>
    </div>
  );
}
