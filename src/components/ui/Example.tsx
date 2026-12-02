import { Lightbulb } from 'lucide-react';

/** A short real-life analogy shown under an explanation. */
export function Example({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">
      <Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600" />
      <span><strong className="font-semibold">Real life: </strong>{children}</span>
    </p>
  );
}
