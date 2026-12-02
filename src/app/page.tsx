import { ArrowRight, BookOpen, FlaskConical, Search, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { MarketBoard } from '@/components/home/MarketBoard';
import { StockSearch } from '@/components/stock/StockSearch';

const STEPS = [
  { Icon: Search, t: 'Find', d: 'Pick a company from the lists or search by name.' },
  { Icon: BookOpen, t: 'Understand', d: 'Read a short summary with every number explained.' },
  { Icon: FlaskConical, t: 'Practice', d: 'Pretend to invest ₹ and see how it could play out. No real money.' },
];

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 p-5 text-white md:p-10">
        <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-sm font-medium"><Sparkles aria-hidden className="size-4 text-pink-200" />Hi Nikki</p>
        <h1 className="text-2xl font-bold leading-tight md:text-4xl">Let’s learn how Indian stocks work — in ₹, step by step.</h1>
        <p className="mt-2 max-w-xl text-white/85">Explore companies, understand the news, and practice with play money. No real risk, ever.</p>
        <div className="mt-5 max-w-xl text-slate-900"><StockSearch /></div>
      </section>

      <MarketBoard />

      <section aria-labelledby="how">
        <h2 id="how" className="mb-3 text-lg font-semibold">How it works</h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {STEPS.map(({ Icon, t, d }, i) => (
            <li key={t} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-800"><Icon aria-hidden className="size-5" /></span>
              <div><p className="font-semibold">{i + 1}. {t}</p><p className="text-sm text-slate-700">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <Link href="/simulator" className="press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-indigo-700 px-5 font-semibold text-white md:inline-flex">
        Start practice investing <ArrowRight aria-hidden className="size-4" />
      </Link>
    </div>
  );
}
