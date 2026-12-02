'use client';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { inr, inrShort, pct } from '@/lib/format';
import type { ProjectionPoint, TimeUnit } from '@/types';

const GAIN = 'var(--gain)';
const LOSS = 'var(--loss)';
const short = (l: string) => l.replace('Week ', 'W').replace('Month ', 'M').replace('Year ', 'Y');

export function ProjectionBarChart({ series, unit, amount }: { series: ProjectionPoint[]; unit: TimeUnit; amount: number }) {
  const [table, setTable] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const last = series.length - 1;
  const idx = Math.min(picked ?? last, last);
  const sel = series[idx];
  const up = sel.changeAbs >= 0;
  const many = series.length > 26;
  const tickEvery = many ? 7 : series.length > 12 ? 1 : 0;

  return (
    <div>
      <p className="mb-2 text-xs text-slate-600">Tap a bar to see its details.</p>
      <div role="img" aria-label={`Bar chart of the imagined value of ${inr(amount)} over ${series.length} ${unit}s. At the end: ${inr(series[last].projected)}, ${pct(series[last].changePct)}.`} className="h-60 w-full md:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={many ? 1 : '14%'}
            onClick={(s: { activeTooltipIndex?: number | string | null }) => {
              const i = Number(s?.activeTooltipIndex);
              if (Number.isFinite(i)) setPicked(i);
            }}>
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted)' }} interval={tickEvery} tickFormatter={short} tickLine={false} />
            <YAxis width={50} tick={{ fontSize: 11, fill: 'var(--muted)' }} tickFormatter={(v: number) => inrShort(v)} tickLine={false} axisLine={false} />
            <Tooltip content={() => null} cursor={{ fill: 'rgba(79,70,229,0.10)' }} />
            <ReferenceLine y={amount} stroke="var(--chart-ref)" strokeDasharray="5 4" label={{ value: 'Money put in', position: 'insideTopLeft', fontSize: 11, fill: 'var(--chart-ref)' }} />
            <Bar dataKey="projected" radius={[4, 4, 0, 0]} isAnimationActive animationDuration={350}>
              {series.map((p, i) => (
                <Cell key={i} cursor="pointer" fill={p.changeAbs >= 0 ? GAIN : LOSS} fillOpacity={i === idx ? 1 : 0.55} stroke={i === idx ? 'var(--foreground)' : 'none'} strokeWidth={2} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div aria-live="polite" className={`pop mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${up ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`} key={idx}>
        <div>
          <p className="text-xs font-medium text-slate-700">{sel.label}</p>
          <p className="text-lg font-bold tabular-nums">{inr(sel.projected)}</p>
        </div>
        <div className={`text-right text-sm font-semibold ${up ? 'text-[var(--gain)]' : 'text-[var(--loss)]'}`}>
          <p className="flex items-center justify-end gap-1">{up ? <TrendingUp aria-hidden className="size-4" /> : <TrendingDown aria-hidden className="size-4" />}{pct(sel.changePct)}</p>
          <p className="font-medium tabular-nums">{up ? '+' : '−'}{inr(Math.abs(sel.changeAbs))}</p>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
        <span className="flex items-center gap-3">
          <span><i className="mr-1 inline-block size-2.5 rounded-sm" style={{ background: GAIN }} />Gain</span>
          <span><i className="mr-1 inline-block size-2.5 rounded-sm" style={{ background: LOSS }} />Loss</span>
        </span>
        <button onClick={() => setTable((t) => !t)} aria-pressed={table} className="min-h-11 px-2 font-medium text-indigo-800 underline">{table ? 'Hide table' : 'View as table'}</button>
      </div>
      {table && (
        <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <caption className="sr-only">Imagined values over time</caption>
            <thead className="sticky top-0 bg-slate-100 text-left"><tr><th scope="col" className="p-2">When</th><th scope="col" className="p-2">Could be</th><th scope="col" className="p-2">Change</th></tr></thead>
            <tbody>{series.map((p) => (
              <tr key={p.label} className="border-t border-slate-100"><th scope="row" className="p-2 font-medium">{p.label}</th><td className="p-2 tabular-nums">{inr(p.projected)}</td>
                <td className={`p-2 tabular-nums ${p.changeAbs >= 0 ? 'text-[var(--gain)]' : 'text-[var(--loss)]'}`}>{pct(p.changePct)}</td></tr>))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
