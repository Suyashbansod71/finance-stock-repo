'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import type { ApiOk, SearchHit } from '@/types';

export function StockSearch({
  onSelect,
  placeholder = 'Search a company, e.g. Reliance',
  autoFocus = false,
}: {
  onSelect?: (hit: SearchHit) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal });
        const j = (await r.json()) as ApiOk<SearchHit[]> | { error: unknown };
        setHits('data' in j ? j.data : []);
        setActive(-1);
        setOpen(true);
      } catch { /* ignore */ }
      setBusy(false);
    }, 300);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const choose = (h: SearchHit) => {
    setOpen(false);
    setQ('');
    if (onSelect) onSelect(h);
    else router.push(`/stock/${encodeURIComponent(h.symbol)}`);
  };

  const submit = () => {
    if (active >= 0 && hits[active]) return choose(hits[active]);
    if (hits[0]) return choose(hits[0]);
    const raw = q.trim().toUpperCase().replace(/\s+/g, '');
    if (raw) choose({ symbol: /\.(NS|BO)$/.test(raw) ? raw : `${raw}.NS`, name: raw, exchange: raw.endsWith('.BO') ? 'BSE' : 'NSE' });
  };

  return (
    <div ref={box} className="relative">
      <label htmlFor={`${listId}-in`} className="sr-only">Search stocks</label>
      <input
        id={`${listId}-in`}
        autoFocus={autoFocus}
        suppressHydrationWarning
        role="combobox"
        aria-expanded={open && hits.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        value={q}
        onChange={(e) => { setQ(e.target.value); if (e.target.value.trim().length < 2) { setHits([]); setBusy(false); } }}
        onFocus={() => hits.length && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(hits.length - 1, a + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
          else if (e.key === 'Enter') { e.preventDefault(); submit(); }
          else if (e.key === 'Escape') setOpen(false);
        }}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="none"
        enterKeyHint="search"
        className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-base shadow-sm placeholder:text-slate-500"
      />
      {busy && <span className="absolute right-4 top-3.5 text-xs text-slate-600">Searching…</span>}
      {open && q.trim().length >= 2 && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-2xl border border-slate-200 bg-white shadow-lg">
          {hits.length === 0 && !busy && <li className="p-4 text-sm text-slate-600">No match. Press Enter to try “{q.trim().toUpperCase()}” anyway.</li>}
          {hits.map((h, i) => (
            <li key={h.symbol} role="option" aria-selected={i === active}>
              <button type="button" onClick={() => choose(h)}
                className={`flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-left ${i === active ? 'bg-indigo-50' : ''}`}>
                <span className="min-w-0"><span className="block truncate font-medium">{h.name}</span><span className="text-xs text-slate-600">{h.symbol}</span></span>
                <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs">{h.exchange}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
