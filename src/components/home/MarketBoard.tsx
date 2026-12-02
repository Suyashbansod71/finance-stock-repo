'use client';
import { ChevronRight, Flame, ShieldAlert, Sprout, TrendingDown, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { inr, pct } from '@/lib/format';
import type { ApiOk, DataSource, MarketBoard as Board, MarketRow } from '@/types';
import { DataSourceBadge } from '../ui/DataSourceBadge';
import { Skeleton } from '../ui';

const TABS = [
  { id: 'popular', label: 'Popular', Icon: Flame, tone: 'text-orange-600', blurb: 'The biggest, best-known companies in India — a good place to start learning.' },
  { id: 'doingWell', label: 'Doing well', Icon: Sprout, tone: 'text-green-700', blurb: 'Prices are above their 1-year average and in the upper half of their yearly range. Past trends only — not a recommendation.' },
  { id: 'careful', label: 'Handle with care', Icon: ShieldAlert, tone: 'text-orange-700', blurb: 'Prices are below their 1-year average and in the lower half of their yearly range. Could recover, could fall more — be extra careful.' },
  { id: 'movers', label: "Today's movers", Icon: TrendingUp, tone: 'text-indigo-700', blurb: 'Biggest rises and falls today.' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const sym = (s: string) => s.replace(/\.(NS|BO)$/, '');

function Change({ v }: { v: number }) {
  const up = v >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${up ? 'bg-[var(--gain-bg)] text-[var(--gain)]' : 'bg-[var(--loss-bg)] text-[var(--loss)]'}`}>
      {up ? <TrendingUp aria-hidden className="size-3" /> : <TrendingDown aria-hidden className="size-3" />}
      <span className="sr-only">{up ? 'up' : 'down'}</span>{pct(v)}
    </span>
  );
}

function Row({ r, flash }: { r: MarketRow; flash?: 'up' | 'down' }) {
  return (
    <li>
      <Link href={`/stock/${r.symbol}`} className={`press flex min-h-16 items-center gap-3 px-3 py-2 hover:bg-slate-50 ${flash ? `flash-${flash}` : ''}`}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-xs font-bold text-indigo-800">{sym(r.symbol).slice(0, 3)}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{r.name}</span>
          <span className="block truncate text-xs text-slate-600">{r.reason}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-semibold tabular-nums">{inr(r.price, 2)}</span>
          <Change v={r.changePct} />
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-slate-400" />
      </Link>
    </li>
  );
}

export function MarketBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [source, setSource] = useState<DataSource>('live');
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<TabId>('popular');
  const [flash, setFlash] = useState<Record<string, 'up' | 'down'>>({});
  const prev = useRef<Record<string, number>>({});

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch('/api/market', { cache: 'no-store' });
        const j = (await r.json()) as ApiOk<Board> | { error: unknown };
        if (!alive) return;
        if (!('data' in j)) return setFailed(true);
        const changes: Record<string, 'up' | 'down'> = {};
        for (const row of [...j.data.ticker, ...j.data.popular, ...j.data.doingWell, ...j.data.careful, ...j.data.gainers, ...j.data.losers]) {
          const old = prev.current[row.symbol];
          if (old != null && old !== row.price) changes[row.symbol] = row.price > old ? 'up' : 'down';
          prev.current[row.symbol] = row.price;
        }
        setBoard(j.data);
        setSource(j.meta.source);
        setFailed(false);
        if (Object.keys(changes).length) {
          setFlash(changes);
          setTimeout(() => alive && setFlash({}), 1500);
        }
      } catch {
        if (alive) setFailed(true);
      }
    };
    load();
    const id = setInterval(() => document.visibilityState === 'visible' && load(), 30_000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  if (!board) {
    return failed
      ? <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-900">Couldn’t load the market lists. Search for a company above instead.</p>
      : <div className="space-y-3"><Skeleton className="h-12" /><Skeleton className="h-72" /></div>;
  }

  const cur = TABS.find((t) => t.id === tab)!;
  const items: { title?: string; rows: MarketRow[] }[] =
    tab === 'movers'
      ? [{ title: 'Rising today', rows: board.gainers }, { title: 'Falling today', rows: board.losers }]
      : [{ rows: board[tab] }];

  return (
    <div className="space-y-4">
      <section aria-label="Live share prices" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-slate-800"><span className="live-dot size-2 rounded-full bg-green-600" />Live prices <span className="font-normal text-slate-600">(updates every 30s)</span></span>
          <DataSourceBadge source={source} />
        </div>
        <div className="marquee-wrap">
          <ul className="marquee">
            {[...board.ticker, ...board.ticker].map((r, i) => (
              <li key={`${r.symbol}-${i}`} aria-hidden={i >= board.ticker.length}>
                <Link href={`/stock/${r.symbol}`} tabIndex={i >= board.ticker.length ? -1 : 0}
                  className={`flex min-h-14 items-center gap-2 border-r border-slate-100 px-4 ${flash[r.symbol] ? `flash-${flash[r.symbol]}` : ''}`}>
                  <span className="text-sm font-bold">{sym(r.symbol)}</span>
                  <span className="text-sm tabular-nums">{inr(r.price, 2)}</span>
                  <Change v={r.changePct} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="explore">
        <h2 id="explore" className="mb-2 text-lg font-semibold">Explore companies</h2>
        <div role="tablist" aria-label="Company lists" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`press flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium ${tab === id ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-slate-300 bg-white text-slate-800'}`}>
              <Icon aria-hidden className="size-4" />{label}
            </button>
          ))}
        </div>
        <p className={`mt-3 flex items-start gap-2 text-sm text-slate-700`}><cur.Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${cur.tone}`} />{cur.blurb}</p>
        <div key={tab} className="pop mt-2 space-y-3">
          {items.map((g) => (
            <div key={g.title ?? 'all'} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {g.title && <h3 className="border-b border-slate-100 bg-slate-50 px-3 py-2 text-sm font-semibold">{g.title}</h3>}
              {g.rows.length === 0
                ? <p className="p-4 text-sm text-slate-600">Nothing here right now.</p>
                : <ul className="divide-y divide-slate-100">{g.rows.map((r) => <Row key={r.symbol} r={r} flash={flash[r.symbol]} />)}</ul>}
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-600">These lists are built only from past price trends to help you learn. They are not tips or recommendations.</p>
      </section>
    </div>
  );
}
