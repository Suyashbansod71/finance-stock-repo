'use client';
import { CloudLightning, GitCompareArrows, Layers, Minus, Plus, Rocket, Scale, Shield, TrendingDown, TrendingUp, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { groupIN, inr, MAX_AMOUNT, MIN_AMOUNT, parseAmount, pct } from '@/lib/format';
import { HORIZON_MAX, SCENARIO_HINT, SCENARIO_LABEL } from '@/lib/projection/config';
import { baseOf } from '@/lib/symbols';
import type { ApiErr, ApiOk, ProjectionResult, Scenario, TimeUnit } from '@/types';
import { StockSearch } from '../stock/StockSearch';
import { Badge, Card, ErrorState, Skeleton } from '../ui';
import { DataSourceBadge } from '../ui/DataSourceBadge';
import { CompareResults } from './CompareResults';
import { ProjectionBarChart } from './ProjectionBarChart';
import { RelatedNews } from './RelatedNews';

const AMOUNT_CHIPS = [5000, 25000, 100000];
const SCENARIOS: { id: Scenario; Icon: typeof Shield }[] = [
  { id: 'conservative', Icon: Shield },
  { id: 'base', Icon: Scale },
  { id: 'optimistic', Icon: Rocket },
  { id: 'bearish', Icon: CloudLightning },
];
const UNITS: { id: TimeUnit; label: string }[] = [
  { id: 'week', label: 'Weeks' },
  { id: 'month', label: 'Months' },
  { id: 'year', label: 'Years' },
];
const PRESETS: Record<TimeUnit, number[]> = { week: [1, 2, 4, 8, 13, 26, 52], month: [1, 3, 6, 9, 12, 18, 24], year: [1, 2, 3, 5, 7, 10] };
const PER_YEAR: Record<TimeUnit, number> = { week: 52, month: 12, year: 1 };

export function SimulatorView({ initialSymbols, initialMode, initialAmount, initialScenario, initialUnit, initialCount }: {
  initialSymbols: string[]; initialMode: 'mix' | 'compare'; initialAmount: number; initialScenario: Scenario; initialUnit: TimeUnit; initialCount: number;
}) {
  const [symbols, setSymbols] = useState<string[]>(initialSymbols.length ? initialSymbols : ['RELIANCE.NS']);
  const [mode, setMode] = useState<'mix' | 'compare'>(initialMode);
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [amount, setAmount] = useState(initialAmount);
  const [scenario, setScenario] = useState<Scenario>(initialScenario);
  const [unit, setUnit] = useState<TimeUnit>(initialUnit);
  const [count, setCount] = useState(initialCount);
  const [res, setRes] = useState<ProjectionResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  const max = HORIZON_MAX[unit];
  const amountOk = amount >= MIN_AMOUNT && amount <= MAX_AMOUNT;
  const compare = mode === 'compare';
  const maxStocks = compare ? 4 : 5;
  const holdings = useMemo(() => symbols.map((s) => ({ symbol: s, weight: weights[s] ?? 1 })), [symbols, weights]);
  const key = JSON.stringify({ holdings, amount, unit, count, retry });

  const changeUnit = (u: TimeUnit) => {
    const years = count / PER_YEAR[unit];
    setUnit(u);
    setCount(Math.min(HORIZON_MAX[u], Math.max(1, Math.round(years * PER_YEAR[u]))));
  };

  useEffect(() => {
    if (compare || !amountOk || !symbols.length) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch('/api/projection', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
          body: JSON.stringify({ holdings, amountInr: amount, scenario, unit, count }),
        });
        const j = (await r.json()) as ApiOk<ProjectionResult> | ApiErr;
        if ('error' in j) { setErr(j.error.message); setRes(null); } else { setRes(j.data); setErr(null); }
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setErr("Couldn't reach the app server. Check your connection.");
      }
      setLoading(false);
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
    // scenario changes only need a re-render of the chart, but the API returns the series for it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, scenario, compare]);

  useEffect(() => {
    const p = new URLSearchParams({ symbols: symbols.join(','), mode, amount: String(amount), scenario, unit, count: String(count) });
    window.history.replaceState(null, '', `?${p}`);
  }, [symbols, mode, amount, scenario, unit, count]);

  const final = res?.scenariosEnd[scenario];
  const fresh = res && res.request.unit === unit && res.request.count === count && res.request.scenario === scenario;

  return (
    <div className="space-y-4 md:grid md:grid-cols-[360px_1fr] md:items-start md:gap-5 md:space-y-0">
      <div className="space-y-4">
        <div role="radiogroup" aria-label="What do you want to do?" className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
          {([['mix', 'One stock or a mix', Layers], ['compare', 'Compare stocks', GitCompareArrows]] as const).map(([id, label, Icon]) => (
            <button key={id} role="radio" aria-checked={mode === id} onClick={() => { setMode(id); if (id === 'compare') setSymbols((a) => a.slice(0, 4)); }}
              className={`press flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-medium ${mode === id ? 'bg-white text-indigo-800 shadow' : 'text-slate-700'}`}>
              <Icon aria-hidden className="size-4" />{label}
            </button>
          ))}
        </div>
        <p className="-mt-2 px-1 text-xs text-slate-600">{compare ? 'Put the same amount in each stock and see who does better in the practice scenario.' : 'Split your play money across one or more stocks as a single mix.'}</p>

        <Card title={compare ? '1. Pick 2–4 stocks to compare' : '1. Pick a stock'}>
          <ul className="mb-3 space-y-2">
            {symbols.map((s) => (
              <li key={s} className="flex items-center gap-2 rounded-xl bg-slate-50 p-2 pl-3">
                <span className="flex-1 font-medium">{baseOf(s)} <span className="text-xs text-slate-600">{s.endsWith('.BO') ? 'BSE' : 'NSE'}</span></span>
                {!compare && symbols.length > 1 && (
                  <label className="flex items-center gap-1 text-xs text-slate-600">Share
                    <input type="number" inputMode="numeric" min={1} max={100} aria-label={`Share of money for ${s}`} value={weights[s] ?? 1}
                      onChange={(e) => setWeights((w) => ({ ...w, [s]: Math.max(1, Number(e.target.value) || 1) }))}
                      className="min-h-11 w-16 rounded-lg border border-slate-300 px-2 text-right text-base" />
                  </label>
                )}
                {symbols.length > (compare ? 2 : 1) && (
                  <button onClick={() => setSymbols((a) => a.filter((x) => x !== s))} aria-label={`Remove ${s}`} className="press grid size-11 place-items-center rounded-lg"><X aria-hidden className="size-4" /></button>
                )}
              </li>
            ))}
          </ul>
          {symbols.length < maxStocks && (
            <StockSearch placeholder={compare ? 'Add a stock to compare' : symbols.length ? 'Add another stock (optional)' : 'Search a company'}
              onSelect={(h) => setSymbols((a) => (a.includes(h.symbol) ? a : [...a, h.symbol]))} />
          )}
          {!compare && symbols.length > 1 && <p className="mt-2 text-xs text-slate-600">Equal “share” numbers split the money equally.</p>}
        </Card>

        <Card title={compare ? '2. Play money in each stock' : '2. Play money to invest'}>
          <label htmlFor="amt" className="sr-only">Amount in rupees</label>
          <div className="flex min-h-12 items-center rounded-2xl border border-slate-300 bg-white px-3 focus-within:border-indigo-600">
            <span className="text-lg text-slate-600">₹</span>
            <input id="amt" inputMode="numeric" value={groupIN(amount)} aria-invalid={!amountOk}
              onChange={(e) => setAmount(parseAmount(e.target.value))}
              className="min-h-11 w-full bg-transparent px-2 text-lg font-semibold tabular-nums outline-none" />
          </div>
          {!amountOk && <p role="alert" className="mt-1 text-sm text-red-700">Enter between {inr(MIN_AMOUNT)} and {inr(MAX_AMOUNT)}.</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {AMOUNT_CHIPS.map((c) => (
              <button key={c} onClick={() => setAmount(c)} aria-pressed={amount === c}
                className={`press min-h-11 rounded-full border px-4 text-sm font-medium ${amount === c ? 'border-indigo-700 bg-indigo-50 text-indigo-800' : 'border-slate-300 bg-white'}`}>{inr(c)}</button>
            ))}
          </div>
        </Card>

        <Card title="3. For how long?">
          <div role="radiogroup" aria-label="Time unit" className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
            {UNITS.map((u) => (
              <button key={u.id} role="radio" aria-checked={unit === u.id} onClick={() => changeUnit(u.id)}
                className={`press min-h-11 rounded-xl text-sm font-medium ${unit === u.id ? 'bg-white text-indigo-800 shadow' : 'text-slate-700'}`}>{u.label}</button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button aria-label="One less" disabled={count <= 1} onClick={() => setCount((c) => Math.max(1, c - 1))} className="press grid size-11 place-items-center rounded-xl border border-slate-300 disabled:opacity-40"><Minus aria-hidden className="size-4" /></button>
            <div className="flex-1 text-center"><span className="text-2xl font-bold tabular-nums">{count}</span> <span className="text-slate-700">{unit}{count === 1 ? '' : 's'}</span></div>
            <button aria-label="One more" disabled={count >= max} onClick={() => setCount((c) => Math.min(max, c + 1))} className="press grid size-11 place-items-center rounded-xl border border-slate-300 disabled:opacity-40"><Plus aria-hidden className="size-4" /></button>
          </div>
          <input type="range" min={1} max={max} value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label={`Number of ${unit}s`} className="mt-1 h-11 w-full accent-indigo-700" />
          <div className="mt-1 flex flex-wrap gap-2">
            {PRESETS[unit].map((n) => (
              <button key={n} onClick={() => setCount(n)} aria-pressed={count === n}
                className={`press min-h-11 min-w-11 rounded-full border px-3 text-sm font-medium ${count === n ? 'border-indigo-700 bg-indigo-50 text-indigo-800' : 'border-slate-300 bg-white'}`}>{n}</button>
            ))}
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <Card title="4. Pick how things go">
          <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {SCENARIOS.map(({ id, Icon }) => {
              const p = compare ? undefined : res?.scenariosEnd[id];
              const active = id === scenario;
              const up = (p?.changeAbs ?? 0) >= 0;
              return (
                <li key={id}>
                  <button onClick={() => setScenario(id)} aria-pressed={active}
                    className={`press h-full w-full rounded-2xl border-2 p-3 text-left ${active ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-white'}`}>
                    <span className="flex items-center gap-1.5 text-sm font-semibold"><Icon aria-hidden className={`size-4 ${active ? 'text-indigo-700' : 'text-slate-600'}`} />{SCENARIO_LABEL[id]}</span>
                    <span className="mt-0.5 block text-xs text-slate-600">{SCENARIO_HINT[id]}</span>
                    {p ? (
                      <span className={`mt-2 flex items-center gap-1 text-sm font-semibold tabular-nums ${up ? 'text-[var(--gain)]' : 'text-[var(--loss)]'}`}>
                        {up ? <TrendingUp aria-hidden className="size-3.5" /> : <TrendingDown aria-hidden className="size-3.5" />}{pct(p.changePct)}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {compare ? (
          <CompareResults symbols={symbols} amount={amount} scenario={scenario} unit={unit} count={count} valid={amountOk} />
        ) : (<>
        <Card>
          {!amountOk ? <p className="py-10 text-center text-sm text-slate-600">Enter a valid amount to see the picture.</p>
            : err ? <ErrorState message={err} onRetry={() => setRetry((n) => n + 1)} />
            : !res ? <Skeleton className="h-72" />
            : <div className={loading || !fresh ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
                <ProjectionBarChart key={`${res.request.unit}-${res.request.count}`} series={res.series} unit={res.request.unit} amount={res.request.amountInr} />
              </div>}
          <p className="mt-2 text-center text-xs font-medium text-slate-600">Imaginary scenario — not a prediction</p>
        </Card>

        {res && final && amountOk && !err && (<>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-600">After {res.horizonLabel} · {SCENARIO_LABEL[scenario]}</p>
              <DataSourceBadge source={res.meta.source} />
            </div>
            <p className="mt-1 text-xl font-bold tabular-nums">{inr(final.principal)} → {inr(final.projected)}</p>
            <p className={`mt-1 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold ${final.changeAbs >= 0 ? 'bg-[var(--gain-bg)] text-[var(--gain)]' : 'bg-[var(--loss-bg)] text-[var(--loss)]'}`}>
              {final.changeAbs >= 0 ? <TrendingUp aria-hidden className="size-4" /> : <TrendingDown aria-hidden className="size-4" />}
              {pct(final.changePct)} (≈ {final.changeAbs >= 0 ? '+' : '−'}{inr(Math.abs(final.changeAbs))})
            </p>
            {res.limitedHistory && <p className="mt-2"><Badge tone="orange">Limited price history — extra rough</Badge></p>}
          </Card>
          <Card title="Why does it look like this?">
            <p className="text-sm leading-relaxed">{res.narrative}</p>
            <RelatedNews symbols={res.request.holdings.map((h) => h.symbol)} />
          </Card>
        </>)}
        </>)}
      </div>
    </div>
  );
}
