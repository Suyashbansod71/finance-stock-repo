'use client';
import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => mo.disconnect();
};
const isDark = () => document.documentElement.classList.contains('dark');

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* private mode */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next ? '#0b0f1a' : '#4f46e5');
  };

  return (
    <button
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggle}
      className="press relative grid h-11 w-[72px] shrink-0 place-items-center"
    >
      <span className={`relative h-9 w-[68px] rounded-full border transition-colors duration-300 ${dark ? 'border-indigo-300 bg-indigo-100' : 'border-slate-300 bg-slate-100'}`}>
        <Sun aria-hidden className={`absolute left-2 top-2 size-5 transition-opacity ${dark ? 'text-slate-500 opacity-60' : 'opacity-0'}`} />
        <Moon aria-hidden className={`absolute right-2 top-2 size-5 transition-opacity ${dark ? 'opacity-0' : 'text-slate-500 opacity-60'}`} />
        <span className={`absolute top-0.5 grid size-7 place-items-center rounded-full bg-indigo-700 text-white shadow transition-all duration-300 ${dark ? 'left-[37px]' : 'left-0.5'}`}>
          {dark ? <Moon aria-hidden className="size-4" /> : <Sun aria-hidden className="size-4" />}
        </span>
      </span>
    </button>
  );
}
