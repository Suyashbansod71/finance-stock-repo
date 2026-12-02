import { NextResponse } from 'next/server';
import type { Meta } from '@/types';
import { NotFoundError } from './data/service';

const CACHE = 's-maxage=1800, stale-while-revalidate=3600';

export const ok = <T,>(data: T, meta: Meta, cache = true) =>
  NextResponse.json({ data, meta }, cache ? { headers: { 'Cache-Control': CACHE } } : undefined);

export const fail = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status });

export function handleError(e: unknown) {
  if (e instanceof NotFoundError) return fail(404, 'not_found', "We couldn't find data for that stock. Check the name and try again.");
  return fail(502, 'upstream_error', "Couldn't reach market data. Please try again in a moment.");
}
