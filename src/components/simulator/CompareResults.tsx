'use client';
import { Trophy, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { inr, inrShort, pct } from '@/lib/format';
import { SCENARIO_LABEL } from '@/lib/projection/config';
import { rankItems, volatilityBand } from '@/lib/projection/narrative';
import { baseOf } from '@/lib/symbols';
import type { ApiErr, ApiOk, CompareResult, Scenario, TimeUnit } from '@/types';
import { Badge, Card, ErrorState, Skeleton } from '../ui';
import { DataSourceBadge } from '../ui/DataSourceBadge';
import { RelatedNews } from './RelatedNews';

const COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
const DASH = ['0', '7 4', '2 4', '10 4 2 4'];
const SCEN: Scenario[] = ['conservative', 'base', 'optimistic', 'bearish'];
const short = (l: string) => l.replace('Week ', 'W').replace('Month ', 'M').replace('Year ', 'Y');
const clean = (n: string) => n.replace(/\s+(Limited|Ltd\.?)$/i, '');

function Change({ v }: { v: number }) {
  const up = v >= 0;
  return (
    <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${up ? 'text-[var(--gain)]' : 'text-[var(--loss)]'}`}>
      {up ? <TrendingUp aria-hidden className="size-3.5" /> : <TrendingDown aria-hidden className="size-3.5" />}{pct(v)}
    </span>
  );
}

export function CompareResults({ symbols, amount, scenario, unit, count, valid }: {
  symbols: string[]; amount: number; scenario: Scenario; unit: TimeUnit; count: number; valid: boolean;
}) {
  const [res, setRes] = useState<CompareResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [retry, setRetry] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const key = JSON.stringify({ symbols, amount, scenario, unit, count, retry });

  useEffect(() => {
    if (!valid || symbols.length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch('/api/compare', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
          body: JSON.stringify({ symbols, amountInr: amount, scenario, unit, count }),
        });
        const j = (await r.json()) as ApiOk<CompareResult> | ApiErr;
        if ('error' in j) { setErr(j.error.message); setRes(null); } else { setRes(j.data); setErr(null); setPicked(null); }
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setErr("Couldn't reach the app server. Check your connection.");
      }
      setBusy(false);
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const ranked = useMemo(() => (res ? rankItems(res.items, scenario) : []), [res, scenario]);
  // Row 0 is "Start" (the money put in) so every line has at least two points, even for a 1-year view.
  const data = useMemo<Record<string, number | string>[]>(
    () => (res ? [
      { label: 'Start', ...Object.fromEntries(res.items.map((_, k) => [`s${k}`, amount])) },
      ...res.items[0].series.map((p, i) => ({
        label: p.label,
        ...Object.fromEntries(res.items.map((it, k) => [`s${k}`, it.series[i].projected])),
      })),
    ] : []),
    [res, amount],
  );

  if (symbols.length < 2)
    return <Card><p className="py-8 text-center text-sm text-slate-700">Add one more stock on the left to start comparing.</p></Card>;
  if (!valid) return <Card><p className="py-8 text-center text-sm text-slate-600">Enter a valid amount to see the comparison.</p></Card>;
  if (err) return <ErrorState message={err} onRetry={() => setRetry((n) => n + 1)} />;
  if (!res) return <Card><Skeleton className="h-72" /></Card>;

  const last = data.length - 1;
  const idx = Math.min(picked ?? last, last);
  const stale = busy || res.request.scenario !== scenario || res.request.unit !== unit || res.request.count !== count || res.request.amountInr !== amount;

  return (
    <div className={`space-y-4 ${stale ? 'opacity-70 transition-opacity' : 'transition-opacity'}`}>
      <Card title={`${inr(amount)} in each — ${SCENARIO_LABEL[scenario]}`}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-600">Tap the chart to compare a moment in time.</p>
          <DataSourceBadge source={res.meta.source} />
        </div>
        <div role="img" aria-label={`Line chart comparing ${res.items.map((i) => clean(i.name)).join(', ')} over ${res.horizonLabel}.`} className="h-64 w-full md:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              onClick={(s: { activeTooltipIndex?: number | string | null }) => { const i = Number(s?.activeTooltipIndex); if (Number.isFinite(i)) setPicked(i); }}>
              <CartesianGrid stroke="var(--grid)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted)' }} tickFormatter={short} interval={data.length > 27 ? 7 : data.length > 13 ? 1 : 0} tickLine={false} />
              <YAxis width={50} tick={{ fontSize: 11, fill: 'var(--muted)' }} tickFormatter={(v: number) => inrShort(v)} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <Tooltip content={() => null} cursor={{ stroke: 'var(--muted)', strokeWidth: 1 }} />
              <ReferenceLine y={amount} stroke="var(--chart-ref)" strokeDasharray="5 4" label={{ value: 'Money put in', position: 'insideBottomLeft', fontSize: 11, fill: 'var(--chart-ref)' }} />
              {res.items.map((it, k) => (
                <Line key={it.symbol} type="monotone" dataKey={`s${k}`} name={baseOf(it.symbol)} stroke={COLORS[k]} strokeDasharray={DASH[k]} strokeWidth={2.75}
                  dot={data.length <= 13 ? { r: 3 } : false} activeDot={{ r: 5 }} isAnimationActive animationDuration={400} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>

        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
          {res.items.map((it, k) => (
            <li key={it.symbol} className="flex items-center gap-1.5">
              <svg width="26" height="8" aria-hidden><line x1="0" y1="4" x2="26" y2="4" stroke={COLORS[k]} strokeWidth="3" strokeDasharray={DASH[k]} /></svg>{baseOf(it.symbol)}
            </li>
          ))}
        </ul>

        <div key={idx} className="pop mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3" aria-live="polite">
          <p className="mb-1 text-xs font-medium text-slate-700">{data[idx].label}</p>
          <ul className="space-y-1">
            {[...res.items.keys()].sort((a, b) => (data[idx][`s${b}`] as number) - (data[idx][`s${a}`] as number)).map((k) => {
              const value = data[idx][`s${k}`] as number;
              const p = { projected: value, changePct: (value / amount - 1) * 100 };
              return (
                <li key={k} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2"><i className="size-2.5 shrink-0 rounded-full" style={{ background: COLORS[k] }} /><span className="truncate font-medium">{baseOf(res.items[k].symbol)}</span></span>
                  <span className="shrink-0 tabular-nums">{inr(p.projected)} <Change v={p.changePct} /></span>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="mt-2 text-center text-xs font-medium text-slate-600">Imaginary scenario — not a prediction</p>
      </Card>

      <Card title={`Who ends where, after ${res.horizonLabel}`}>
        <ol className="space-y-2">
          {ranked.map((it, r) => {
            const k = res.items.findIndex((x) => x.symbol === it.symbol);
            const p = it.scenariosEnd[scenario];
            return (
              <li key={it.symbol} className="rounded-xl border border-slate-200 p-3" style={{ borderLeft: `5px solid ${COLORS[k]}` }}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-semibold"><span className="truncate">{clean(it.name)}</span>
                      {r === 0 && <Badge tone="amber"><Trophy aria-hidden className="size-3" />Highest here</Badge>}</p>
                    <p className="text-xs text-slate-600">{baseOf(it.symbol)} · {volatilityBand(it.sigma)} · biggest past fall {Math.abs(it.maxDrawdown * 100).toFixed(0)}%</p>
                  </div>
                  <Change v={p.changePct} />
                </div>
                <p className="mt-1 text-lg font-bold tabular-nums">{inr(p.principal)} → {inr(p.projected)}</p>
              </li>
            );
          })}
        </ol>
      </Card>

      <Card title="How each does in every scenario">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <caption className="sr-only">Change after {res.horizonLabel} by scenario</caption>
            <thead><tr className="text-left text-xs text-slate-600">
              <th scope="col" className="p-2">Stock</th>{SCEN.map((s) => <th key={s} scope="col" className={`p-2 text-right ${s === scenario ? 'text-indigo-800' : ''}`}>{SCENARIO_LABEL[s]}</th>)}
            </tr></thead>
            <tbody>{res.items.map((it, k) => (
              <tr key={it.symbol} className="border-t border-slate-100">
                <th scope="row" className="p-2 text-left font-medium"><i className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: COLORS[k] }} />{baseOf(it.symbol)}</th>
                {SCEN.map((s) => <td key={s} className={`p-2 text-right ${s === scenario ? 'bg-indigo-50' : ''}`}><Change v={it.scenariosEnd[s].changePct} /></td>)}
              </tr>))}</tbody>
          </table>
        </div>
        <button onClick={() => setTable((t) => !t)} aria-pressed={table} className="mt-1 min-h-11 text-xs font-medium text-indigo-800 underline">{table ? 'Hide rupee values' : 'Show in rupees'}</button>
        {table && (
          <ul className="mt-1 space-y-1 text-sm">
            {res.items.map((it) => (
              <li key={it.symbol}><span className="font-medium">{baseOf(it.symbol)}:</span> {SCEN.map((s) => `${SCENARIO_LABEL[s]} ${inr(it.scenariosEnd[s].projected)}`).join(' · ')}</li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Why do they differ?">
        <p className="text-sm leading-relaxed">{res.narrative}</p>
        {res.limitedHistory && <p className="mt-2"><Badge tone="orange">Limited price history — extra rough</Badge></p>}
        <RelatedNews symbols={res.request.symbols} />
      </Card>
    </div>
  );
}
