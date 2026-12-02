import type { CompareItem, ProjectionPoint, Scenario } from '@/types';
import { inr } from '../format';
import { SCENARIO_BLURB, SCENARIO_LABEL } from './config';

export const volatilityBand = (sigma: number) =>
  sigma < 0.2 ? 'moves fairly gently' : sigma <= 0.35 ? 'has noticeable ups and downs' : 'swings a lot';

export function buildNarrative(opts: {
  names: string[];
  scenario: Scenario;
  sigma: number;
  maxDrawdown: number;
  final: ProjectionPoint;
  multiple: boolean;
  limitedHistory: boolean;
  horizon: string;
  years: number;
}) {
  const { names, scenario, sigma, maxDrawdown, final, multiple, limitedHistory, horizon, years } = opts;
  const who = names.length === 1 ? names[0] : 'This mix of stocks';
  const blurb = SCENARIO_BLURB[scenario];
  const up = final.changeAbs >= 0;
  const out: string[] = [];

  out.push(
    `${who} ${volatilityBand(sigma)} (its price has typically moved by about ${(sigma * 100).toFixed(0)}% up or down over a year).`,
  );
  out.push(
    `In the ${SCENARIO_LABEL[scenario]} scenario we assume a ${blurb.descriptor} outcome, one where about ${blurb.outOfTen} out of 10 similar periods would turn out worse.`,
  );
  out.push(
    `Under that picture, ${inr(final.principal)} could become about ${inr(final.projected)} after ${horizon} (${up ? 'a gain' : 'a loss'} of ${inr(Math.abs(final.changeAbs))}).`,
  );
  out.push(
    `In the past, ${multiple ? 'these stocks' : 'this stock'} fell as much as ${Math.abs(maxDrawdown * 100).toFixed(0)}% from a peak. Dips like this are normal, but they can be stressful if you need the money soon.`,
  );
  if (scenario === 'bearish') {
    out.push(
      'The bearish picture includes a temporary slump a couple of months in, followed by a partial recovery, so the bars dip before they rise.',
    );
    if (up) out.push("Even this 'bad' scenario ended positive because this stock has historically moved less.");
  }
  if (multiple)
    out.push('We treat each stock separately here. In real life stocks often move together, so actual swings can be bigger.');
  if (limitedHistory) out.push('There is limited price history for at least one stock, so treat these numbers as extra rough.');
  if (years > 1) out.push('Over several years, gains build on earlier gains (compounding), which is why longer periods can look bigger — and the range of outcomes gets wider too.');
  out.push('This is a practice picture, not a promise.');
  return out.join(' ');
}

const shortName = (n: string) => n.replace(/\s+(Limited|Ltd\.?)$/i, '');

export function rankItems(items: CompareItem[], scenario: Scenario) {
  return [...items].sort((a, b) => b.scenariosEnd[scenario].projected - a.scenariosEnd[scenario].projected);
}

export function buildCompareNarrative(opts: {
  items: CompareItem[];
  scenario: Scenario;
  amount: number;
  horizon: string;
  limitedHistory: boolean;
}) {
  const { items, scenario, amount, horizon, limitedHistory } = opts;
  const ranked = rankItems(items, scenario);
  const top = ranked[0];
  const bottom = ranked[ranked.length - 1];
  const f = (i: CompareItem) => i.scenariosEnd[scenario];
  const out: string[] = [];
  out.push(
    `We pretended to put ${inr(amount)} in each stock and ran the same ${SCENARIO_LABEL[scenario]} scenario for ${horizon}.`,
  );
  out.push(
    `${shortName(top.name)} ends highest at about ${inr(f(top).projected)} (${f(top).changePct >= 0 ? '+' : '−'}${Math.abs(f(top).changePct).toFixed(1)}%), while ${shortName(bottom.name)} ends lowest at about ${inr(f(bottom).projected)} (${f(bottom).changePct >= 0 ? '+' : '−'}${Math.abs(f(bottom).changePct).toFixed(1)}%).`,
  );
  const wild = [...items].sort((a, b) => b.sigma - a.sigma)[0];
  const calm = [...items].sort((a, b) => a.sigma - b.sigma)[0];
  if (wild.symbol !== calm.symbol)
    out.push(
      `${shortName(wild.name)} has swung the most in the past (about ${(wild.sigma * 100).toFixed(0)}% a year) while ${shortName(calm.name)} has been calmer (about ${(calm.sigma * 100).toFixed(0)}%). A bigger swinger can climb higher or fall further.`,
    );
  out.push('A higher number here is not a reason to pick a stock — each outcome comes from the same practice rules, not from knowing the future.');
  if (limitedHistory) out.push('At least one stock has limited price history, so treat its numbers as extra rough.');
  return out.join(' ');
}
