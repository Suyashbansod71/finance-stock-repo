'use client';
import { BookOpen, FlaskConical, House, Info } from 'lucide-react';
import Link from 'next/link';
import { DisclaimerNavCell } from './DisclaimerButton';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/', label: 'Home', Icon: House },
  { href: '/simulator', label: 'Practice', Icon: FlaskConical },
  { href: '/learn', label: 'Learn', Icon: BookOpen },
  { href: '/methodology', label: 'About', Icon: Info },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {ITEMS.map((i) => {
          const active = i.href === '/' ? path === '/' : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={active ? 'page' : undefined}
                className={`press flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${active ? 'text-indigo-700' : 'text-slate-600'}`}>
                <i.Icon aria-hidden className="size-5" strokeWidth={active ? 2.5 : 2} />
                {i.label}
              </Link>
            </li>
          );
        })}
        <li><DisclaimerNavCell /></li>
      </ul>
    </nav>
  );
}
