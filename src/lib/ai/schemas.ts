import { z } from 'zod';

export const SummarySchema = z.object({
  whatsHappening: z.string().min(20).max(900),
  bullCase: z.array(z.string().max(200)).min(1).max(4),
  bearCase: z.array(z.string().max(200)).min(1).max(4),
  sentiment: z.enum(['positive', 'neutral', 'cautious']),
  sentimentScore: z.number().min(-1).max(1),
  jargonBuster: z.array(z.object({ term: z.string(), meaning: z.string() })).max(6),
});
export type AiSummary = z.infer<typeof SummarySchema>;

const BANNED = [/\bbuy\b/i, /\bsell\b/i, /guarantee/i, /sure-?shot/i, /will rise/i, /will fall/i, /target price/i];
export const containsAdvice = (o: AiSummary) => {
  const text = [o.whatsHappening, ...o.bullCase, ...o.bearCase, ...o.jargonBuster.map((j) => j.meaning)].join(' ');
  return BANNED.some((re) => re.test(text));
};
