import type { HistoryStats, NewsItem, Sentiment, StockQuote, StockSummary } from '@/types';
import { inrCompact } from '../format';
import { volatilityBand } from '../projection/narrative';

const POS = ['profit up', 'profit rises', 'record', 'upgrade', 'surge', 'jumps', 'gains', 'beats', 'wins', 'expands', 'growth', 'strong'];
const NEG = ['probe', 'falls', 'fall ', 'downgrade', 'loss', 'slump', 'drops', 'plunge', 'fraud', 'penalty', 'misses', 'weak', 'cuts', 'lawsuit'];

export function scoreHeadlines(headlines: string[]): number {
  let pos = 0;
  let neg = 0;
  for (const h of headlines.map((x) => x.toLowerCase() + ' ')) {
    pos += POS.filter((w) => h.includes(w)).length;
    neg += NEG.filter((w) => h.includes(w)).length;
  }
  return (pos - neg) / (pos + neg + 1);
}

export const sentimentLabel = (s: number): Sentiment => (s > 0.15 ? 'positive' : s < -0.15 ? 'cautious' : 'neutral');

export function ruleBasedSummary(
  quote: Omit<StockQuote, 'meta'>,
  stats: HistoryStats | null,
  news: NewsItem[],
): Omit<StockSummary, 'meta'> {
  const score = Math.max(-1, Math.min(1, scoreHeadlines(news.map((n) => n.title))));
  const parts: string[] = [];
  parts.push(`${quote.name} ${quote.sector ? `is a ${quote.sector.toLowerCase()} company. ` : 'trades on the Indian stock market. '}`.trim());

  const { week52High: hi, week52Low: lo, price } = quote;
  if (hi && lo && hi > lo) {
    const pos = (price - lo) / (hi - lo);
    parts.push(
      `The share price is ${pos > 0.66 ? 'in the upper part' : pos < 0.33 ? 'in the lower part' : 'near the middle'} of its 1-year range.`,
    );
  }
  if (stats) {
    if (stats.vs200dma != null)
      parts.push(
        `It is trading ${stats.vs200dma >= 0 ? 'above' : 'below'} its 200-day average price, which is a rough sign of a ${stats.vs200dma >= 0 ? 'rising' : 'weak'} trend.`,
      );
    parts.push(
      `Over the last ${stats.years.toFixed(0)} years its price ${stats.cagrPct >= 0 ? 'grew' : 'shrank'} about ${Math.abs(stats.cagrPct).toFixed(1)}% a year on average, and it ${volatilityBand(stats.annualVolatility)}.`,
    );
  }
  parts.push(
    news.length
      ? `Recent headlines look ${sentimentLabel(score) === 'positive' ? 'mostly positive' : sentimentLabel(score) === 'cautious' ? 'a bit worrying' : 'mixed'}.`
      : 'We could not find recent headlines.',
  );

  const bull: string[] = [];
  const bear: string[] = [];
  if (stats && stats.cagrPct > 10) bull.push('Its price has grown steadily over the past few years');
  if (stats && stats.vs200dma != null && stats.vs200dma > 0) bull.push('The price is above its 200-day average');
  if (quote.marketCapInr && quote.marketCapInr > 1e13) bull.push(`It is a very large company (market cap ${inrCompact(quote.marketCapInr)})`);
  if (score > 0.15) bull.push('Recent news tone is positive');
  if (!bull.length) bull.push('It is an established, listed company with public reporting');

  if (stats && stats.annualVolatility > 0.3) bear.push('The price swings a lot, so short-term losses are possible');
  if (stats && stats.maxDrawdown < -0.3) bear.push(`It has fallen as much as ${Math.abs(stats.maxDrawdown * 100).toFixed(0)}% from a peak before`);
  if (quote.peRatio == null) bear.push('It has no reported profit right now, so P/E is not available');
  else if (quote.peRatio > 35) bear.push('The price is high compared with its profits (high P/E)');
  if (score < -0.15) bear.push('Recent news tone is cautious');
  if (!bear.length) bear.push('Share prices can fall in a weak market, even for good companies');

  return {
    whatsHappening: parts.join(' '),
    bullCase: bull.slice(0, 3),
    bearCase: bear.slice(0, 3),
    sentiment: sentimentLabel(score),
    sentimentScore: +score.toFixed(2),
    jargonBuster: [
      { term: 'Market cap', meaning: "The total price of all the company's shares together." },
      { term: 'P/E ratio', meaning: 'How many rupees you pay for each ₹1 of yearly profit. Higher can mean pricier.' },
      { term: 'Volatility', meaning: 'How much the price jumps up and down.' },
    ],
    generatedBy: 'rules',
  };
}
