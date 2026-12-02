export type Exchange = 'NSE' | 'BSE';
export type Sentiment = 'positive' | 'neutral' | 'cautious';
export type DataSource = 'live' | 'cache' | 'stale' | 'mock';
export type Scenario = 'conservative' | 'base' | 'optimistic' | 'bearish';
export type TimeUnit = 'week' | 'month' | 'year';

export interface Meta {
  source: DataSource;
  fetchedAt: string;
}

export interface StockQuote {
  symbol: string;
  name: string;
  exchange: Exchange;
  currency: 'INR';
  price: number;
  changePct: number;
  marketCapInr: number | null;
  peRatio: number | null;
  week52High: number | null;
  week52Low: number | null;
  sector: string | null;
  industry: string | null;
  meta: Meta;
}

export interface NewsItem {
  title: string;
  link: string;
  source: string;
  publishedAt: string;
}

export interface HistoryStats {
  years: number;
  cagrPct: number;
  annualDriftLog: number;
  annualVolatility: number;
  maxDrawdown: number;
  lastClose: number;
  /** price vs 200-day average, as a fraction (0.05 = 5% above). null if unknown */
  vs200dma?: number | null;
}

export interface StockSummary {
  whatsHappening: string;
  bullCase: string[];
  bearCase: string[];
  sentiment: Sentiment;
  sentimentScore: number;
  jargonBuster: { term: string; meaning: string }[];
  generatedBy: 'gemini' | 'rules';
  meta: Meta;
}

export interface SearchHit {
  symbol: string;
  name: string;
  exchange: Exchange;
}

export interface ProjectionRequest {
  holdings: { symbol: string; weight: number }[];
  amountInr: number;
  scenario: Scenario;
  unit: TimeUnit;
  count: number;
}

export interface ProjectionPoint {
  label: string;
  t: number;
  principal: number;
  projected: number;
  changeAbs: number;
  changePct: number;
}

export interface ProjectionResult {
  request: ProjectionRequest;
  series: ProjectionPoint[];
  scenariosEnd: Record<Scenario, ProjectionPoint>;
  horizonLabel: string;
  assumptions: { mu: number; sigma: number; sentiment: number; shrinkWeight: number };
  holdingsInfo: { symbol: string; name: string; weight: number; source: DataSource }[];
  limitedHistory: boolean;
  narrative: string;
  disclaimer: string;
  meta: Meta;
}

export interface ApiOk<T> {
  data: T;
  meta: Meta;
}
export interface ApiErr {
  error: { code: string; message: string };
}

export interface MarketRow {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
  marketCapInr: number | null;
  /** price vs 200-day average, fraction (0.05 = 5% above) */
  trend: number | null;
  /** 0..1 position inside the 52-week range */
  rangePos: number | null;
  reason: string;
}

export interface MarketBoard {
  ticker: MarketRow[];
  popular: MarketRow[];
  doingWell: MarketRow[];
  careful: MarketRow[];
  gainers: MarketRow[];
  losers: MarketRow[];
}

export interface CompareItem {
  symbol: string;
  name: string;
  source: DataSource;
  /** typical yearly swing (volatility), after sentiment adjustment */
  sigma: number;
  maxDrawdown: number;
  series: ProjectionPoint[];
  scenariosEnd: Record<Scenario, ProjectionPoint>;
}

export interface CompareResult {
  request: { symbols: string[]; amountInr: number; scenario: Scenario; unit: TimeUnit; count: number };
  horizonLabel: string;
  items: CompareItem[];
  limitedHistory: boolean;
  narrative: string;
  meta: Meta;
}
