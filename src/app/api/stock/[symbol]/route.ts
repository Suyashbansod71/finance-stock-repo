import { fail, handleError, ok } from '@/lib/api';
import { getQuote } from '@/lib/data/service';
import { normalizeSymbol } from '@/lib/symbols';

export async function GET(_req: Request, ctx: { params: Promise<{ symbol: string }> }) {
  const symbol = normalizeSymbol((await ctx.params).symbol);
  if (!symbol) return fail(400, 'bad_symbol', 'That does not look like a valid NSE/BSE symbol.');
  try {
    const r = await getQuote(symbol);
    return ok(r.data, r.meta);
  } catch (e) {
    return handleError(e);
  }
}
