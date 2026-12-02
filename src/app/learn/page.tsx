import { Activity, ArrowDownRight, Building2, CalendarRange, Coins, Gauge, Landmark, Layers, Newspaper, Percent, Scale, Sprout } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Example } from '@/components/ui/Example';

export const metadata = { title: 'Learn — NikkiVest' };

const TERMS: { Icon: LucideIcon; term: string; idea: string; real: string }[] = [
  { Icon: Building2, term: 'Share', idea: 'A small slice of ownership in a company.',
    real: 'A pizza shop is split into 100 shares. If you hold 1 share, you own 1% of the shop and its profits.' },
  { Icon: Coins, term: 'Market cap', idea: 'The price tag of the whole company: share price × number of shares.',
    real: 'The pizza shop has 100 shares at ₹50 each, so the whole shop is worth ₹5,000. Big Indian companies are worth ₹1 Lakh Crore or more.' },
  { Icon: Percent, term: 'P/E ratio', idea: 'How many rupees you pay for each ₹1 of yearly profit. Higher means pricier.',
    real: 'A juice stall earns ₹10,000 a year. If it is sold for ₹2,00,000, the P/E is 20 — it would take about 20 years of profit to earn your money back.' },
  { Icon: Activity, term: 'Volatility', idea: 'How much a price jumps up and down.',
    real: 'A smooth highway is calm. A road full of speed breakers is volatile — you still get there, but the ride is bumpy.' },
  { Icon: CalendarRange, term: '52-week high & low', idea: 'The highest and lowest price in the last year.',
    real: 'Tomatoes cost ₹80/kg in summer and ₹10/kg in winter. If today they cost ₹70, you are near the yearly high.' },
  { Icon: ArrowDownRight, term: 'Drawdown', idea: 'How far a price fell from its peak.',
    real: 'A phone sold at ₹30,000 drops to ₹21,000 after a new model arrives. That is a 30% drawdown. Prices fall sometimes — it is normal.' },
  { Icon: Sprout, term: 'Compounding', idea: 'Gains that start earning their own gains.',
    real: 'You lend ₹100 at 10% a year. After year 1 you have ₹110. In year 2 you earn 10% on ₹110, so you get ₹121 — the extra ₹1 is interest on interest.' },
  { Icon: Gauge, term: 'CAGR', idea: 'The steady yearly growth that would turn the start price into the end price.',
    real: 'A train trip has fast and slow stretches, but you can say “it averaged 60 km/h”. CAGR is that average speed for your money.' },
  { Icon: Landmark, term: 'NSE & BSE', idea: "India's two main stock exchanges.",
    real: 'Think of two big wholesale markets in one city. The same mangoes are sold in both, at almost the same price.' },
  { Icon: Newspaper, term: 'News mood', idea: 'Whether recent headlines sound positive, neutral or cautious.',
    real: 'If everyone says a restaurant is great, you lean towards trying it. But you still check the menu — mood is a hint, not proof.' },
  { Icon: Scale, term: 'Bull & bear case', idea: 'Reasons a stock could do well (bull) and reasons it could struggle (bear).',
    real: 'Two friends argue about buying a used car: one lists its good points, the other lists its problems. You hear both before deciding.' },
];

const STEPS = [
  ['Check the mood', 'Is the news positive, neutral or cautious?'],
  ['Look at the numbers', 'Is the price near its yearly high or low? Is the P/E very high?'],
  ['Hear both sides', 'Read the reasons it could rise and the reasons it could struggle.'],
];

export default function Learn() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Learn in 2 minutes</h1>
        <p className="mt-1 text-sm text-slate-700">Each idea comes with an everyday example.</p>
      </header>

      <section aria-labelledby="steps">
        <h2 id="steps" className="mb-2 flex items-center gap-2 text-lg font-semibold"><Layers aria-hidden className="size-5 text-indigo-700" />Read a stock page in 30 seconds</h2>
        <ol className="grid gap-2 md:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-3 rounded-2xl bg-indigo-50 p-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-indigo-700 text-sm font-bold text-white">{i + 1}</span>
              <p className="text-sm"><strong className="block">{t}</strong>{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="words">
        <h2 id="words" className="mb-2 text-lg font-semibold">Key ideas</h2>
        <dl className="grid gap-3 md:grid-cols-2">
          {TERMS.map(({ Icon, term, idea, real }) => (
            <div key={term} className="rounded-2xl border border-slate-200 bg-white p-4">
              <dt className="flex items-center gap-2 font-semibold text-indigo-900">
                <span className="grid size-8 place-items-center rounded-lg bg-indigo-100"><Icon aria-hidden className="size-4" /></span>{term}
              </dt>
              <dd className="mt-2 text-sm">{idea}</dd>
              <dd><Example>{real}</Example></dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
