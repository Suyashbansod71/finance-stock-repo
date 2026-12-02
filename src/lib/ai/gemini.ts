import { GoogleGenAI } from '@google/genai';
import type { HistoryStats, NewsItem, StockQuote } from '@/types';
import { buildPrompt, GEMINI_MODEL } from './prompts';
import { containsAdvice, SummarySchema, type AiSummary } from './schemas';

const GEMINI_TIMEOUT_MS = 8000;
const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('gemini timeout')), ms);
    p.then(resolve, reject).finally(() => clearTimeout(t));
  });

/** Returns a validated summary, or null on any failure (caller falls back to rules). */
export async function geminiSummary(
  quote: Omit<StockQuote, 'meta'>,
  stats: HistoryStats | null,
  news: NewsItem[],
): Promise<AiSummary | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const ai = new GoogleGenAI({ apiKey: key });
  const prompt = buildPrompt(quote, stats, news);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await withTimeout(
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: { responseMimeType: 'application/json', temperature: 0.3 },
        }),
        GEMINI_TIMEOUT_MS,
      );
      const parsed = SummarySchema.safeParse(JSON.parse(res.text ?? ''));
      if (parsed.success && !containsAdvice(parsed.data)) return parsed.data;
    } catch {
      /* retry once, then fall back */
    }
  }
  return null;
}
