import { SimulatorView } from '@/components/simulator/SimulatorView';
import { MAX_AMOUNT, MIN_AMOUNT } from '@/lib/format';
import { HORIZON_MAX } from '@/lib/projection/config';
import { normalizeSymbol } from '@/lib/symbols';
import type { Scenario, TimeUnit } from '@/types';

export const metadata = { title: 'Practice Investing — NikkiVest' };
const SC: Scenario[] = ['conservative', 'base', 'optimistic', 'bearish'];
const UN: TimeUnit[] = ['week', 'month', 'year'];

export default async function SimulatorPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]);
  const syms = [...new Set((one('symbols') ?? one('symbol') ?? '').split(',').map((x) => normalizeSymbol(x)).filter((x): x is string => !!x))].slice(0, 5);
  const mode = one('mode') === 'compare' ? 'compare' : 'mix';
  const amt = Number(one('amount'));
  const sc = one('scenario') as Scenario;
  const unit = UN.includes(one('unit') as TimeUnit) ? (one('unit') as TimeUnit) : 'year';
  const c = Math.round(Number(one('count')));
  const count = c >= 1 && c <= HORIZON_MAX[unit] ? c : 1;
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Practice Investing</h1>
      <p className="mb-4 text-sm text-slate-700">Pretend to invest in a stock with play money and see how it <em>could</em> turn out. It is a practice picture, not a prediction.</p>
      <SimulatorView
        initialSymbols={mode === 'compare' ? syms.slice(0, 4) : syms}
        initialMode={mode}
        initialAmount={amt >= MIN_AMOUNT && amt <= MAX_AMOUNT ? Math.round(amt) : 25000}
        initialScenario={SC.includes(sc) ? sc : 'base'}
        initialUnit={unit}
        initialCount={count}
      />
    </div>
  );
}
