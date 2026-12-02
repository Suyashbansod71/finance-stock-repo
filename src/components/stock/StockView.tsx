'use client';
import { ArrowRight, ArrowUpRight, GitCompareArrows, Newspaper, TrendingDown, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { inr, inrCompact, pct, timeAgo } from '@/lib/format';
import { baseOf, withExchange } from '@/lib/symbols';
import { useApi } from '@/lib/useApi';
import type { Exchange, NewsItem, Sentiment, StockQuote, StockSummary } from '@/types';
import { Badge, Card, ErrorState, Skeleton, Tooltip } from '../ui';
import { DataSourceBadge } from '../ui/DataSourceBadge';

function PriceHeader({ q }: { q: StockQuote }) {
  const up = q.changePct >= 0;
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold leading-tight">{q.name}</h1>
          <p className="text-sm text-slate-600">{q.symbol}</p>
        </div>
        <div role="group" aria-label="Exchange" className="flex shrink-0 overflow-hidden rounded-xl border border-slate-300">
          {(['NSE', 'BSE'] as Exchange[]).map((ex) => (
            <Link key={ex} href={`/stock/${withExchange(q.symbol, ex)}`} replace aria-current={q.exchange === ex ? 'true' : undefined}
              className={`flex min-h-11 min-w-14 items-center justify-center px-3 text-sm font-medium ${q.exchange === ex ? 'bg-indigo-700 text-white' : 'bg-white text-slate-700'}`}>{ex}</Link>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-3xl font-bold tabular-nums">{inr(q.price, 2)}</span>
        <span className={`rounded-lg px-2 py-1 text-sm font-semibold ${up ? 'bg-[var(--gain-bg)] text-[var(--gain)]' : 'bg-[var(--loss-bg)] text-[var(--loss)]'}`}>
          {up ? <TrendingUp aria-hidden className="mr-1 inline size-4" /> : <TrendingDown aria-hidden className="mr-1 inline size-4" />}{pct(q.changePct)}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
        {q.sector && <span>{q.sector}</span>}
        <DataSourceBadge source={q.meta.source} />
      </div>
    </Card>
  );
}

const MOOD: Record<Sentiment, { label: string; pos: number; color: string }> = {
  positive: { label: 'Positive', pos: 85, color: 'bg-green-600' },
  neutral: { label: 'Neutral', pos: 50, color: 'bg-slate-500' },
  cautious: { label: 'Cautious', pos: 15, color: 'bg-orange-500' },
};

function SentimentMeter({ s }: { s: Sentiment }) {
  const m = MOOD[s];
  return (
    <Card title="Mood of the news">
      <div role="img" aria-label={`News mood: ${m.label}`} className="relative h-3 rounded-full bg-gradient-to-r from-orange-300 via-slate-200 to-green-300">
        <span className={`absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow ${m.color}`} style={{ left: `${m.pos}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-xs text-slate-600"><span>Cautious</span><span>Neutral</span><span>Positive</span></div>
      <p className="mt-2 font-semibold">{m.label}</p>
    </Card>
  );
}

function StatTile({ label, value, help }: { label: string; value: string; help: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xs font-medium text-slate-600"><Tooltip text={help}>{label}</Tooltip></p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function KeyStats({ q }: { q: StockQuote }) {
  const na = 'Not available';
  return (
    <Card title="Key numbers">
      <div className="grid grid-cols-2 gap-2">
        <StatTile label="P/E ratio" value={q.peRatio != null ? q.peRatio.toFixed(1) : na}
          help={q.peRatio != null ? 'How many rupees you pay for each ₹1 of yearly profit. Higher can mean pricier.' : 'P/E needs profits; this company currently has none reported.'} />
        <StatTile label="Market cap" value={q.marketCapInr != null ? inrCompact(q.marketCapInr) : na}
          help="The total price of all the company's shares together. 1 Crore = 1,00,00,000." />
        <StatTile label="52-week high" value={q.week52High != null ? inr(q.week52High, 2) : na} help="The highest price in the last year." />
        <StatTile label="52-week low" value={q.week52Low != null ? inr(q.week52Low, 2) : na} help="The lowest price in the last year." />
      </div>
    </Card>
  );
}

function BullBear({ s }: { s: StockSummary }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Card title="Why it could do well"><p className="mb-1 text-xs font-medium text-[var(--gain)]">Bull case</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">{s.bullCase.map((b) => <li key={b}>{b}</li>)}</ul></Card>
      <Card title="Why it could struggle"><p className="mb-1 text-xs font-medium text-[var(--loss)]">Bear case</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">{s.bearCase.map((b) => <li key={b}>{b}</li>)}</ul></Card>
    </div>
  );
}

function News({ items }: { items: NewsItem[] }) {
  return (
    <Card title="Latest headlines" icon={<Newspaper aria-hidden className="size-4" />}>
      {items.length === 0 ? <p className="text-sm text-slate-600">No recent headlines found.</p> : (
        <ul className="divide-y divide-slate-100">
          {items.map((n) => (
            <li key={n.link + n.title}>
              <a href={n.link} target="_blank" rel="noopener noreferrer" className="block min-h-11 py-2.5">
                <span className="block text-sm font-medium">{n.title}</span>
                <span className="text-xs text-slate-600">{n.source} · {timeAgo(n.publishedAt)} <ArrowUpRight aria-hidden className="inline size-3" /></span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function StockView({ symbol }: { symbol: string }) {
  const quote = useApi<StockQuote>(`/api/stock/${symbol}`);
  const summary = useApi<StockSummary>(quote.state.status === 'ok' ? `/api/summary/${symbol}` : null);
  const news = useApi<NewsItem[]>(quote.state.status === 'ok' ? `/api/news/${symbol}` : null);

  if (quote.state.status === 'loading') return <div className="space-y-3"><Skeleton className="h-36" /><Skeleton className="h-40" /><Skeleton className="h-24" /></div>;
  if (quote.state.status === 'error')
    return <div className="space-y-3"><ErrorState message={quote.state.message} onRetry={quote.retry} />
      <Link href="/" className="flex min-h-11 items-center text-indigo-700 underline">← Back to search</Link></div>;

  const q = quote.state.res.data;
  const s = summary.state.status === 'ok' ? summary.state.res.data : null;

  return (
    <div className="space-y-3 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0">
      <div className="space-y-3">
        <PriceHeader q={q} />
        <Card title="What's happening?">
          {summary.state.status === 'loading' && <div className="space-y-2"><Skeleton className="h-4" /><Skeleton className="h-4" /><Skeleton className="h-4 w-2/3" /></div>}
          {summary.state.status === 'error' && <ErrorState message={summary.state.message} onRetry={summary.retry} />}
          {s && (<>
            <p className="text-sm leading-relaxed">{s.whatsHappening}</p>
            <p className="mt-2"><Badge tone={s.generatedBy === 'gemini' ? 'indigo' : 'slate'}>
              {s.generatedBy === 'gemini' ? 'AI-written summary — may contain mistakes' : 'Auto-written from numbers & headlines'}</Badge></p>
            {s.jargonBuster.length > 0 && (
              <details className="mt-3 text-sm"><summary className="flex min-h-11 cursor-pointer items-center font-medium text-indigo-800">Jargon buster</summary>
                <dl className="space-y-1">{s.jargonBuster.map((j) => <div key={j.term}><dt className="inline font-semibold">{j.term}: </dt><dd className="inline">{j.meaning}</dd></div>)}</dl></details>)}
          </>)}
        </Card>
        {s && <SentimentMeter s={s.sentiment} />}
        {s && <BullBear s={s} />}
      </div>
      <div className="space-y-3">
        <KeyStats q={q} />
        {news.state.status === 'loading' ? <Skeleton className="h-40" /> : news.state.status === 'ok' ? <News items={news.state.res.data} /> : null}
        <Link href={`/simulator?symbol=${q.symbol}`} className="press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-indigo-700 px-5 font-semibold text-white">Practice investing in {baseOf(q.symbol)} <ArrowRight aria-hidden className="size-4" /></Link>
        <Link href={`/simulator?mode=compare&symbols=${q.symbol}`} className="press flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-indigo-300 bg-white px-5 font-semibold text-indigo-800"><GitCompareArrows aria-hidden className="size-4" />Compare {baseOf(q.symbol)} with another stock</Link>
      </div>
    </div>
  );
}
