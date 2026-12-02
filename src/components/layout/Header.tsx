import { APP_NAME } from '@/lib/brand';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from './ThemeToggle';
import Link from 'next/link';

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-bold tracking-tight text-indigo-800">
          <Logo className="size-9" />
          {APP_NAME}
        </Link>
        <div className="flex items-center gap-1">
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {[['/simulator', 'Practice investing'], ['/learn', 'Learn'], ['/methodology', 'About']].map(([h, l]) => (
            <Link key={h} href={h} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100">{l}</Link>
          ))}
        </nav>
        <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
