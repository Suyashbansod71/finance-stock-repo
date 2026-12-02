import { describe, expect, it } from 'vitest';
import { groupIN, inr, inrCompact, inrShort, parseAmount, pct } from './format';

describe('format', () => {
  it('groups rupees the Indian way', () => {
    expect(inr(100000).replace(/\s/g, '')).toBe('₹1,00,000');
    expect(inr(10000000).replace(/\s/g, '')).toBe('₹1,00,00,000');
  });
  it('formats percentages with sign', () => {
    expect(pct(9.24)).toBe('+9.2%');
    expect(pct(-3.06)).toBe('−3.1%');
  });
  it('formats market cap in Cr / Lakh Cr', () => {
    expect(inrCompact(19960000000000)).toBe('₹19.96 Lakh Cr');
    expect(inrCompact(50000000000)).toBe('₹5,000 Cr');
  });
  it('short labels', () => {
    expect(inrShort(100000)).toBe('₹1L');
    expect(inrShort(25000)).toBe('₹25K');
    expect(inrShort(10000000)).toBe('₹1Cr');
  });
  it('parses digits only', () => {
    expect(parseAmount('₹ 1,00,000')).toBe(100000);
    expect(parseAmount('')).toBe(0);
    expect(groupIN(2500000)).toBe('25,00,000');
  });
});
