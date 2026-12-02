'use client';
import { useId, useState } from 'react';

export function Card({ title, icon, children, className = '' }: { title?: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      {title && <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-slate-900">{icon}{title}</h2>}
      {children}
    </section>
  );
}

const TONES = {
  slate: 'bg-slate-100 text-slate-800',
  green: 'bg-[var(--gain-bg)] text-[var(--gain)]',
  red: 'bg-[var(--loss-bg)] text-[var(--loss)]',
  amber: 'bg-amber-100 text-amber-900',
  orange: 'bg-orange-100 text-orange-900',
  indigo: 'bg-indigo-100 text-indigo-900',
};
export function Badge({ tone = 'slate', children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-xl bg-slate-200 ${className}`} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
      <p>{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 min-h-11 rounded-xl bg-red-700 px-4 font-medium text-white">Try again</button>
      )}
    </div>
  );
}

/** Tap-friendly tooltip (works on phones): a small "?" button reveals the definition. */
export function Tooltip({ text, children }: { text: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {children}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label="What does this mean?"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex size-6 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700"
      >
        ?
      </button>
      {open && (
        <span id={id} role="note" className="basis-full text-xs font-normal text-slate-600">{text}</span>
      )}
    </span>
  );
}
