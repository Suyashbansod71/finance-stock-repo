'use client';
import { TriangleAlert, X } from 'lucide-react';
import { createContext, useContext, useEffect, useState } from 'react';
import { RISK_DISCLAIMER } from '@/lib/disclaimer';

const Ctx = createContext<() => void>(() => {});

/** Holds the notice popup; triggers (nav cell on phones, floating icon on desktop) open it. */
export function DisclaimerProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <Ctx.Provider value={() => setOpen(true)}>
      {children}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 md:items-center" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="disc-title" onClick={(e) => e.stopPropagation()}
            className="pop w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-2 flex items-center justify-between">
              <h2 id="disc-title" className="flex items-center gap-2 text-lg font-semibold text-amber-900">
                <TriangleAlert aria-hidden className="size-5" />Please read
              </h2>
              <button onClick={() => setOpen(false)} aria-label="Close" autoFocus className="press grid size-11 place-items-center rounded-lg"><X aria-hidden className="size-5" /></button>
            </div>
            <p className="text-sm leading-relaxed text-slate-800">{RISK_DISCLAIMER}</p>
            <button onClick={() => setOpen(false)} className="press mt-4 min-h-12 w-full rounded-xl bg-indigo-700 font-semibold text-white">I understand</button>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

/** Desktop: small floating icon at the bottom-right. Hidden on phones (they use the nav cell). */
export function DisclaimerFloatingButton() {
  const open = useContext(Ctx);
  return (
    <button onClick={open} aria-label="Important notice: this is not investment advice" aria-haspopup="dialog"
      className="press fixed bottom-5 right-5 z-40 hidden size-12 place-items-center rounded-full border border-amber-300 bg-amber-100 text-amber-900 shadow-lg md:grid">
      <TriangleAlert aria-hidden className="size-6" />
    </button>
  );
}

/** Phones: a cell inside the bottom tab bar, so it can never overlap another tab. */
export function DisclaimerNavCell() {
  const open = useContext(Ctx);
  return (
    <button onClick={open} aria-label="Important notice: this is not investment advice" aria-haspopup="dialog"
      className="press flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs font-medium text-amber-700">
      <TriangleAlert aria-hidden className="size-5" />
      Notice
    </button>
  );
}
