import { BadgeIndianRupee, Database, EyeOff, FlaskConical, GitCompareArrows, Newspaper, Scale, Dices } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Example } from '@/components/ui/Example';
import * as C from '@/lib/projection/config';

export const metadata = { title: 'About — NikkiVest' };

const pc = (n: number) => `${(n * 100).toFixed(0)}%`;

const BLOCKS: { Icon: LucideIcon; t: string; d: string; real: string }[] = [
  { Icon: Database, t: 'Where the numbers come from',
    d: 'Prices come from Yahoo Finance and headlines from Google News (just the headline and a link). If live data is down, you will see a “Sample data” badge.',
    real: 'Like checking prices in the morning newspaper — sometimes a little late. Sample data is a practice menu with pretend prices.' },
  { Icon: FlaskConical, t: 'What practice investing does',
    d: 'It looks at how bumpy a stock’s price has been, then draws a range of possible outcomes. Nothing is predicted.',
    real: 'Like a flight simulator: the controls feel real, but nobody gets hurt if you crash.' },
  { Icon: Dices, t: 'The four scenarios',
    d: 'Rough patch, Below average, Typical and Good run are four points on the range of outcomes.',
    real: 'Picture 10 monsoons. In a “Typical” one, about half were worse. In a “Rough patch”, only 1 in 10 was worse. In a “Good run”, 8 in 10 were worse.' },
  { Icon: Scale, t: 'We stay modest on purpose',
    d: `A stock that grew fast is not assumed to do so again. We blend its record with a normal ${pc(C.PRIOR_ANNUAL_RETURN)} a year and cap growth between ${pc(C.MIN_ANNUAL)} and +${pc(C.MAX_ANNUAL)}.`,
    real: 'A student who topped one exam is not assumed to top every exam. We mix their score with the class average.' },
  { Icon: Newspaper, t: 'News mood',
    d: `Positive or cautious headlines nudge growth by at most ±${(C.SENTIMENT_DRIFT * 100).toFixed(0)} points a year. A small tilt, not a driver.`,
    real: 'If friends rave about a restaurant, you lean towards it a little — but you still don’t skip checking the menu.' },
  { Icon: GitCompareArrows, t: 'Compare stocks',
    d: 'The same amount goes into each stock and the same scenario runs for each, so the race is fair.',
    real: 'Give two friends ₹5,000 each and watch both for a year. Whoever ends higher in one practice run is not guaranteed to win next time.' },
  { Icon: EyeOff, t: 'What we leave out',
    d: 'Brokerage, taxes, dividends, and the fact that stocks often fall together. Real results can be better or worse.',
    real: 'Like a trip budget that ignores petrol and tolls — the plan looks neat, but the real bill will differ.' },
];

export default function About() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">How this app works</h1>
        <p className="mt-1 text-sm text-slate-700">Short version: it’s a learning toy, not advice. Each part comes with an everyday example.</p>
      </header>

      <ul className="grid gap-3 md:grid-cols-2">
        {BLOCKS.map(({ Icon, t, d, real }) => (
          <li key={t} className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-800"><Icon aria-hidden className="size-5" /></span>{t}
            </h2>
            <p className="mt-2 text-sm text-slate-800">{d}</p>
            <Example>{real}</Example>
          </li>
        ))}
      </ul>

      <details className="rounded-2xl border border-slate-200 bg-white p-4">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold"><BadgeIndianRupee aria-hidden className="size-5 text-indigo-700" />The maths (optional)</summary>
        <div className="mt-2 space-y-2 text-sm text-slate-700">
          <p><code className="rounded bg-slate-100 px-1">value = amount × exp((μ − σ²/2)·t + z·σ·√t)</code></p>
          <Example>μ is the usual yearly growth, σ is the bumpiness and t is time. The longer the time, the wider the spread — like a weather forecast that gets less certain the further ahead it looks.</Example>
          <p>The rough patch also adds a temporary slump (10–30%) between weeks {C.BEAR_WINDOW_START_WEEK}–{C.BEAR_WINDOW_END_WEEK}, then a partial recovery.</p>
          <p>With several stocks, each is modelled separately and added up.</p>
        </div>
      </details>
    </div>
  );
}
