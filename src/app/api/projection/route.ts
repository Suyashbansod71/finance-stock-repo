import { z } from 'zod';
import { fail, handleError, ok } from '@/lib/api';
import { getQuote, getStats, getSummary } from '@/lib/data/service';
import { MAX_AMOUNT, MIN_AMOUNT } from '@/lib/format';
import { adjustParams, buildPortfolioSeries, type PortfolioHolding } from '@/lib/projection';
import { buildNarrative } from '@/lib/projection/narrative';
import { HORIZON_MAX } from '@/lib/projection/config';
import { horizonLabel } from '@/lib/projection';
import { isLimited } from '@/lib/projection/stats';
import { normalizeSymbol } from '@/lib/symbols';
import { RISK_DISCLAIMER } from '@/lib/disclaimer';
import type { DataSource, ProjectionResult, Scenario } from '@/types';

const Body = z.object({
  holdings: z
    .array(z.object({ symbol: z.string().min(1).max(25), weight: z.number().positive().max(1000) }))
    .min(1)
    .max(5),
  amountInr: z.number().min(MIN_AMOUNT).max(MAX_AMOUNT),
  scenario: z.enum(['conservative', 'base', 'optimistic', 'bearish']),
  unit: z.enum(['week', 'month', 'year']),
  count: z.number().int().min(1).max(52),
}).refine((b) => b.count <= HORIZON_MAX[b.unit], { message: 'too long' });

const SCENARIOS: Scenario[] = ['conservative', 'base', 'optimistic', 'bearish'];

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return fail(400, 'bad_json', 'Request body must be JSON.');
  }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return fail(400, 'bad_request', 'Please check the stocks, amount (₹500 – ₹1 Cr), scenario and time period.');
  const body = parsed.data;

  const symbols = body.holdings.map((h) => normalizeSymbol(h.symbol));
  if (symbols.some((s) => !s)) return fail(400, 'bad_symbol', 'One of the symbols is not valid.');

  try {
    const total = body.holdings.reduce((a, h) => a + h.weight, 0);
    const loaded = await Promise.all(
      body.holdings.map(async (h, i) => {
        const symbol = symbols[i]!;
        const [quote, stats, summary] = await Promise.all([getQuote(symbol), getStats(symbol), getSummary(symbol, { ai: false })]);
        return { symbol, weight: h.weight / total, quote, stats, summary };
      }),
    );

    const holdings: PortfolioHolding[] = loaded.map((l) => ({
      weight: l.weight,
      stats: l.stats.data,
      sentiment: l.summary.data.sentimentScore,
    }));

    const series = buildPortfolioSeries(body.amountInr, holdings, body.scenario, body.unit, body.count);
    const endOf = (sc: Scenario) => buildPortfolioSeries(body.amountInr, holdings, sc, body.unit, body.count).at(-1)!;
    const scenariosEnd = Object.fromEntries(SCENARIOS.map((s) => [s, endOf(s)])) as ProjectionResult['scenariosEnd'];
    const horizon = horizonLabel(body.unit, body.count);
    const yearsAhead = body.unit === 'year' ? body.count : body.unit === 'month' ? body.count / 12 : body.count / 52;

    const wavg = (f: (l: (typeof loaded)[number]) => number) => loaded.reduce((a, l) => a + l.weight * f(l), 0);
    const params = loaded.map((l) => adjustParams(l.stats.data, l.summary.data.sentimentScore));
    const sigma = loaded.reduce((a, l, i) => a + l.weight * params[i].sigma, 0);
    const mu = loaded.reduce((a, l, i) => a + l.weight * params[i].mu, 0);
    const limitedHistory = loaded.some((l) => isLimited(l.stats.data.years));

    const sources = loaded.flatMap((l) => [l.quote.meta.source, l.stats.meta.source]);
    const order: DataSource[] = ['mock', 'stale', 'cache', 'live'];
    const source = order.find((o) => sources.includes(o)) ?? 'live';

    const result: ProjectionResult = {
      request: { holdings: loaded.map((l) => ({ symbol: l.symbol, weight: l.weight })), amountInr: body.amountInr, scenario: body.scenario, unit: body.unit, count: body.count },
      series,
      scenariosEnd,
      horizonLabel: horizon,
      assumptions: { mu, sigma, sentiment: wavg((l) => l.summary.data.sentimentScore), shrinkWeight: wavg((l) => adjustParams(l.stats.data).shrinkWeight) },
      holdingsInfo: loaded.map((l) => ({ symbol: l.symbol, name: l.quote.data.name, weight: l.weight, source: l.quote.meta.source })),
      limitedHistory,
      narrative: buildNarrative({
        names: loaded.map((l) => l.quote.data.name),
        scenario: body.scenario,
        sigma,
        maxDrawdown: wavg((l) => l.stats.data.maxDrawdown),
        final: scenariosEnd[body.scenario],
        horizon: `${horizon}`,
        years: yearsAhead,
        multiple: loaded.length > 1,
        limitedHistory,
      }),
      disclaimer: RISK_DISCLAIMER,
      meta: { source, fetchedAt: new Date().toISOString() },
    };
    return ok(result, result.meta, false);
  } catch (e) {
    return handleError(e);
  }
}
