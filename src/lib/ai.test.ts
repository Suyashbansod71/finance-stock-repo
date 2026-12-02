import { describe, expect, it } from 'vitest';
import { scoreHeadlines } from './ai/ruleBasedSummary';
import { containsAdvice } from './ai/schemas';
import { normalizeSymbol } from './symbols';

describe('rules & safety', () => {
  it('scores headlines', () => {
    expect(scoreHeadlines(['Record profit, upgrade to strong growth'])).toBeGreaterThan(0);
    expect(scoreHeadlines(['Probe into fraud as shares slump'])).toBeLessThan(0);
    expect(scoreHeadlines([])).toBe(0);
  });
  it('flags advice words', () => {
    const base = { whatsHappening: 'x'.repeat(30), bullCase: ['a'], bearCase: ['b'], sentiment: 'neutral' as const, sentimentScore: 0, jargonBuster: [] };
    expect(containsAdvice(base)).toBe(false);
    expect(containsAdvice({ ...base, whatsHappening: 'You should buy this now, guaranteed!!!!!!' })).toBe(true);
  });
  it('normalizes symbols', () => {
    expect(normalizeSymbol(' reliance ')).toBe('RELIANCE.NS');
    expect(normalizeSymbol('500325.bo')).toBe('500325.BO');
    expect(normalizeSymbol('bad symbol!')).toBeNull();
    expect(normalizeSymbol('')).toBeNull();
  });
});
