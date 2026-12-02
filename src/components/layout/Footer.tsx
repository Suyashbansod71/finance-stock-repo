import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <p className="mx-auto max-w-5xl px-4 py-5 text-xs text-slate-600">
        Learning tool only, not investment advice. Data from Yahoo Finance (unofficial) and Google News; may be delayed or wrong.{' '}
        <Link href="/methodology" className="underline">How it works</Link>
      </p>
    </footer>
  );
}
