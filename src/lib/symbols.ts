import type { Exchange } from '@/types';

export const SYMBOL_RE = /^[A-Z0-9&\-]{1,20}\.(NS|BO)$/;

/** Uppercase, trim, default to .NS when no suffix. Returns null if invalid. */
export function normalizeSymbol(input: string): string | null {
  let s = decodeURIComponent(input ?? '').trim().toUpperCase();
  if (!s) return null;
  if (!/\.(NS|BO)$/.test(s)) s = `${s}.NS`;
  return SYMBOL_RE.test(s) ? s : null;
}

export const exchangeOf = (symbol: string): Exchange => (symbol.endsWith('.BO') ? 'BSE' : 'NSE');
export const baseOf = (symbol: string) => symbol.replace(/\.(NS|BO)$/, '');
export const withExchange = (symbol: string, ex: Exchange) =>
  `${baseOf(symbol)}${ex === 'BSE' ? '.BO' : '.NS'}`;
