import { z } from 'zod';
import { fail, handleError, ok } from '@/lib/api';
import { getQuote, getStats, getSummary } from '@/lib/data/service';
import { MAX_AMOUNT, MIN_AMOUNT } from '@/lib/format';
import { adjustParams, buildSeries, horizonLabel } from '@/lib/projection';
import { HORIZON_MAX } from '@/lib/projection/config';
import { buildCompareNarrative } from '@/lib/projection/narrative';
import { isLimited } from '@/lib/projection/stats';
import { normalizeSymbol } from '@/lib/symbols';
import type { CompareItem, CompareResult, DataSource, Scenario } from '@/types';

const Body = z
  .object({
    symbols: z.array(z.string().min(1).max(25)).min(2).max(4),
    amountInr: z.number().min(MIN_AMOUNT).max(MAX_AMOUNT),
    scenario: z.enum(['conservative', 'base', 'optimistic', 'bearish']),
    unit: z.enum(['week', 'month', 'year']),
    count: z.number().int().min(1).max(52),
  })
  .refine((b) => b.count <= HORIZON_MAX[b.unit]);

const SCENARIOS: Scenario[] = ['conservative', 'base', 'optimistic', 'bearish'];

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return fail(400, 'bad_json', 'Request body must be JSON.');
  }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return fail(400, 'bad_request', 'Pick 2–4 stocks, an amount (₹500 – ₹1 Cr) and a time period.');
  const b = parsed.data;

  const symbols = b.symbols.map(normalizeSymbol);
  if (symbols.some((s) => !s)) return fail(400, 'bad_symbol', 'One of the symbols is not valid.');
  const uniq = [...new Set(symbols as string[])];
  if (uniq.length < 2) return fail(400, 'bad_request', 'Pick at least 2 different stocks.');

  try {
    const loaded = await Promise.all(
      uniq.map(async (symbol) => {
        const [quote, stats, summary] = await Promise.all([getQuote(symbol), getStats(symbol), getSummary(symbol, { ai: false })]);
        return { symbol, quote, stats, summary };
      }),
    );

    const items: CompareItem[] = loaded.map((l) => {
      const sentiment = l.summary.data.sentimentScore;
      const st = l.stats.data;
      const endOf = (sc: Scenario) => buildSeries(b.amountInr, st, sc, b.unit, b.count, sentiment).at(-1)!;
      return {
        symbol: l.symbol,
        name: l.quote.data.name,
        source: l.quote.meta.source,
        sigma: adjustParams(st, sentiment).sigma,
        maxDrawdown: st.maxDrawdown,
        series: buildSeries(b.amountInr, st, b.scenario, b.unit, b.count, sentiment),
        scenariosEnd: Object.fromEntries(SCENARIOS.map((s) => [s, endOf(s)])) as CompareItem['scenariosEnd'],
      };
    });

    const limitedHistory = loaded.some((l) => isLimited(l.stats.data.years));
    const horizon = horizonLabel(b.unit, b.count);
    const sources = loaded.flatMap((l) => [l.quote.meta.source, l.stats.meta.source]);
    const order: DataSource[] = ['mock', 'stale', 'cache', 'live'];
    const source = order.find((o) => sources.includes(o)) ?? 'live';

    const result: CompareResult = {
      request: { symbols: uniq, amountInr: b.amountInr, scenario: b.scenario, unit: b.unit, count: b.count },
      horizonLabel: horizon,
      items,
      limitedHistory,
      narrative: buildCompareNarrative({ items, scenario: b.scenario, amount: b.amountInr, horizon, limitedHistory }),
      meta: { source, fetchedAt: new Date().toISOString() },
    };
    return ok(result, result.meta, false);
  } catch (e) {
    return handleError(e);
  }
}
