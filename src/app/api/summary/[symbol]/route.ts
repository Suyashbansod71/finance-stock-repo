import { fail, handleError, ok } from '@/lib/api';
import { getSummary } from '@/lib/data/service';
import { rateLimit } from '@/lib/rateLimit';
import { normalizeSymbol } from '@/lib/symbols';

export async function GET(req: Request, ctx: { params: Promise<{ symbol: string }> }) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!rateLimit(`summary:${ip}`, 20, 60_000)) return fail(429, 'rate_limited', 'Too many requests. Please wait a minute.');
  const symbol = normalizeSymbol((await ctx.params).symbol);
  if (!symbol) return fail(400, 'bad_symbol', 'That does not look like a valid NSE/BSE symbol.');
  try {
    const r = await getSummary(symbol);
    return ok(r.data, r.meta);
  } catch (e) {
    return handleError(e);
  }
}
