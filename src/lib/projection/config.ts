import type { Scenario } from '@/types';

export const TRADING_DAYS = 252;
export const PRIOR_ANNUAL_RETURN = 0.11; // long-run Indian equity assumption
export const SHRINK_FULL_WEIGHT_YEARS = 10;
export const MIN_ANNUAL = -0.05;
export const MAX_ANNUAL = 0.25;
export const SENTIMENT_DRIFT = 0.03;
export const SENTIMENT_VOL = 0.15;
export const MIN_HISTORY_DAYS = 250;

export const BEAR_WINDOW_START_WEEK = 8;
export const BEAR_WINDOW_END_WEEK = 20;
export const BEAR_SHOCK_MIN = 0.1;
export const BEAR_SHOCK_MAX = 0.3;

export const Z: Record<Scenario, number> = {
  conservative: -0.52,
  base: 0,
  optimistic: 0.84,
  bearish: -1.28,
};

export const SCENARIO_LABEL: Record<Scenario, string> = {
  conservative: 'Below average',
  base: 'Typical',
  optimistic: 'Good run',
  bearish: 'Rough patch',
};

export const SCENARIO_HINT: Record<Scenario, string> = {
  conservative: 'Slightly worse than usual',
  base: 'A middle-of-the-road outcome',
  optimistic: 'Things go better than usual',
  bearish: 'The market turns against it',
};

export const HORIZON_MAX = { week: 52, month: 24, year: 10 } as const;

export const SCENARIO_BLURB: Record<Scenario, { descriptor: string; outOfTen: number }> = {
  conservative: { descriptor: 'slightly below-average', outOfTen: 3 },
  base: { descriptor: 'typical', outOfTen: 5 },
  optimistic: { descriptor: 'better-than-usual', outOfTen: 8 },
  bearish: { descriptor: 'rough', outOfTen: 1 },
};
