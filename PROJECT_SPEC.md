# PROJECT_SPEC.md — "Nivesh Explorer" (working name)
A free, personal, educational web app for Indian retail beginners to explore NSE/BSE stocks in ₹, read plain-English summaries of news and sentiment, and visualize hypothetical 1-year "what-if" outcomes.

> **Instructions for the AI coding assistant:** Build in the phases of Section 7. Keep everything on free tiers. Use TypeScript strictly. Every screen that shows a projection MUST show the disclaimer component (Section 4.5). Never present projections as predictions.

---

## 1. Executive Summary & Core User Flow

### 1.1 Goals
- **Market:** NSE (`.NS`) and BSE (`.BO`) stocks, shown in ₹ using the Indian numbering system (`en-IN`: ₹1,00,000 = 1 Lakh; ₹1,00,00,000 = 1 Crore).
- **Persona:** A complete beginner. No jargon without a one-line explanation. Reading level: ~Class 8.
- **Budget:** ₹0. Only free npm packages, free APIs, Vercel Hobby hosting.
- **Nature:** Personal educational/simulation tool. **Not SEBI-registered investment advice.**

### 1.2 Core user flow
1. **Land** on the home page: search bar, a few "popular" chips (RELIANCE, TCS, HDFCBANK, INFY), and a short "How this works" strip.
2. **Search** a company ("reli" → autocomplete → `RELIANCE.NS`). User may toggle NSE / BSE.
3. **Stock page** loads, showing:
   - Price header (₹ price, day change %, exchange, sector).
   - **"What's happening?"** AI summary of recent news.
   - **Key numbers** with tooltips: P/E, Market Cap (₹ Cr / ₹ Lakh Cr), 52-week high/low.
   - **Bull case / Bear case** cards.
   - **Sentiment meter** (Positive / Neutral / Cautious).
   - Latest headlines (links to the original source).
4. **Click "Try a what-if"** → Simulator opens, pre-filled with this ticker.
5. **Inputs:** ticker(s), amount in ₹ (quick chips: ₹5,000 / ₹25,000 / ₹1,00,000, or custom), scenario (Conservative / Base / Optimistic / Bearish).
6. **Output:** Toggle **Weeks (52) | Months (12) | 1 Year**. A bar chart compares principal vs. projected value, with +X% / −Y% labels. A plain-English narrative explains why the chart looks like it does.
7. **Disclaimers** appear on every stock page and every simulator result.

### 1.3 Non-goals (MVP)
No login, no real trading, no portfolio sync, no paid data, no price alerts, no F&O/crypto/mutual funds.

---

## 2. Recommended 100% Free Node.js Tech Stack

| Layer | Choice | Cost | Notes |
|---|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Free | UI + API route handlers in one project |
| Styling | **Tailwind CSS** | Free | Mobile-first |
| Charts | **Recharts** | Free | `BarChart`, `ResponsiveContainer`, custom tooltip |
| Validation | **Zod** | Free | Validate all API inputs and Gemini JSON output |
| Stock data | **yahoo-finance2** | Free, no key | Unofficial Yahoo wrapper; can break or rate-limit |
| News | **rss-parser** + Google News RSS | Free, no key | |
| AI summaries | **@google/genai** (Gemini API free tier) | Free tier | Key stored in `GEMINI_API_KEY` env var |
| Cache | In-memory `Map` w/ TTL (+ optional file cache in dev) | Free | See 3.5 |
| Testing | **Vitest** | Free | Unit-test all math in `lib/projection` |
| Hosting | **Vercel Hobby** | Free | Personal, non-commercial use only |

**Scripts to scaffold:**
```bash
npx create-next-app@latest nivesh-explorer --typescript --tailwind --app --src-dir --eslint
cd nivesh-explorer
npm i recharts yahoo-finance2 rss-parser @google/genai zod
npm i -D vitest
```

**Environment variables (`.env.local`, never commit):**
```
GEMINI_API_KEY=...
USE_MOCK_DATA=false      # set true to force mock fallbacks
```

---

## 3. Zero-Cost Indian Stock Data & News Strategy

### 3.1 Ticker conventions
- NSE: `SYMBOL.NS` (e.g., `RELIANCE.NS`, `TCS.NS`, `HDFCBANK.NS`, `TATAMOTORS.NS`)
- BSE: `SYMBOL.BO` (or numeric code, e.g., `500325.BO`)
- Normalize user input: uppercase, trim, default to `.NS` if no suffix.
- Verify current symbols via search. Companies rename or demerge (e.g., Tata Motors corporate restructuring), so **don't hardcode tickers as always valid**. Handle "not found" gracefully.

### 3.2 Stock data — `yahoo-finance2` (in API routes only, never in the browser)
Check the installed major version's README for the import style. v2 uses `import yahooFinance from 'yahoo-finance2'`; v3 uses `new YahooFinance()`. Wrap this in ONE module (`src/lib/data/yahoo.ts`) so a version change touches one file.

Calls needed:
- `search(query)` → autocomplete (filter results to exchanges NSI/BSE).
- `quote(symbol)` → price, change %, market cap, trailing P/E, 52-wk high/low, currency.
- `quoteSummary(symbol, { modules: ['assetProfile', 'summaryDetail', 'defaultKeyStatistics'] })` → sector, industry.
- `historical(symbol, { period1, period2, interval: '1d' })` (or `chart()` if `historical` is deprecated in the installed version) → 3–5 years of daily closes for CAGR/volatility.

Normalize everything into the app's own types (Section 6) so UI never touches raw Yahoo shapes. Missing fields (e.g., P/E for loss-making firms) → `null` and UI shows "Not available" with an explanation ("P/E needs profits; this company currently has none reported").

### 3.3 News — `rss-parser` + Google News RSS
```ts
const url = `https://news.google.com/rss/search?q=${encodeURIComponent(companyName + ' stock')}&hl=en-IN&gl=IN&ceid=IN:en`;
```
- Use the **company name** (not the ticker) for better results; append `NSE` if noisy.
- Keep the 10 most recent items: `title`, `link`, `source`, `pubDate`. Do not copy full article text; show headline + link to the source.
- De-duplicate by normalized title.

### 3.4 AI summarizer — Gemini free tier (`@google/genai`)
- Server-side only. Use a current Flash-class model; keep the model name in one config constant because names change.
- Input: company name, key metrics, ≤10 headlines, computed volatility/trend. Ask for **strict JSON** and validate with Zod. If invalid → one retry → fall back to rule-based text (3.6).
- Sketch:
```ts
import { GoogleGenAI } from '@google/genai';
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
const res = await ai.models.generateContent({
  model: GEMINI_MODEL,
  contents: prompt,
  config: { responseMimeType: 'application/json', temperature: 0.3 },
});
```
- **Prompt rules** (put in `src/lib/ai/prompts.ts`):
  - "Explain to a beginner in India. Avoid jargon; if you must use a term, explain it in brackets."
  - "Use only the headlines and numbers provided. Do not invent facts, prices, or targets."
  - "Never say 'buy', 'sell', 'will rise', or 'guaranteed'. Use 'could', 'might', 'has historically'."
  - "Return JSON: `{ whatsHappening, bullCase: string[], bearCase: string[], sentiment: 'positive'|'neutral'|'cautious', sentimentScore: -1..1, jargonBuster: {term, meaning}[] }`"
- Treat headline text as untrusted data: it goes into the prompt as quoted data, never as instructions.

### 3.5 Caching & resilience
- `src/lib/cache.ts`: `getOrSet(key, ttlMs, fetcher)` with a `Map<string,{value,expires}>`. Default **TTL 30 min** (quotes 15 min, history 6 h, AI summary 60 min, key `summary:${symbol}`).
- **Caveat:** on Vercel serverless, memory is per-instance and cold starts reset it. That's acceptable for a personal app. Also set `Cache-Control: s-maxage=1800, stale-while-revalidate` on route responses so Vercel's edge cache helps.
- **Stale-on-error:** if a fetch fails, serve the expired cached value with `meta.stale = true`.
- **Mock fallback:** `src/data/mock/*.json` for ~10 stocks (RELIANCE, TCS, HDFCBANK, INFY, ICICIBANK, TATAMOTORS, SBIN, ITC, BHARTIARTL, WIPRO). Chain: **fresh cache → live fetch → stale cache → mock → friendly error**. Every response includes `meta: { source: 'live'|'cache'|'stale'|'mock', fetchedAt }`, and the UI shows a small "Sample data" badge when `source === 'mock'`.
- **Gemini quota:** on 429 or error use the rule-based summary (3.6). Add a simple per-IP rate limit (e.g., 20 req/min) on `/api/summary` to protect the free quota.

### 3.6 Rule-based fallback summary (no AI)
Template text from numbers: trend (price vs. 200-day average), 1-yr return, volatility band, 52-week position. Sentiment from a tiny keyword scorer over headlines (positive words: "profit up", "record", "upgrade"; negative: "probe", "falls", "downgrade", "loss"). Score = (pos − neg) / (pos + neg + 1).

---

## 4. UI/UX & Wireframe Layout

### 4.1 Pages
| Route | Purpose |
|---|---|
| `/` | Hero search, popular chips, how-it-works, disclaimer footer |
| `/stock/[symbol]` | Research page (Module A) |
| `/simulator` (`?symbol=&amount=&scenario=`) | What-if simulator (Module B) |
| `/learn` (optional) | Glossary: P/E, market cap, volatility, CAGR, drawdown |

### 4.2 Component hierarchy
```
RootLayout
├─ Header (logo, search, link to Simulator)
├─ DisclaimerBanner (slim, dismissible per session, but footer copy always present)
└─ pages
   ├─ HomePage
   │   ├─ StockSearch (debounced 300ms, keyboard accessible)
   │   └─ PopularStocks
   ├─ StockPage
   │   ├─ PriceHeader (name, ₹ price, change badge, exchange toggle NSE/BSE)
   │   ├─ DataSourceBadge (live / cached / sample)
   │   ├─ WhatsHappeningCard
   │   ├─ SentimentMeter
   │   ├─ BullBearCards
   │   ├─ KeyStatsGrid → StatTile (with <Tooltip> plain-English definition)
   │   ├─ NewsList → NewsItem
   │   └─ CTA: "Try a what-if for this stock"
   └─ SimulatorPage
       ├─ SimulatorForm (TickerPicker, AmountInput, ScenarioSelector)
       ├─ TimeframeToggle (Weeks | Months | 1 Year)
       ├─ ProjectionBarChart (Recharts)
       ├─ ResultSummary (principal → projected, ±%, ±₹)
       ├─ NarrativeCard (plain-English "why")
       ├─ ScenarioCompareStrip (4 scenarios side-by-side, 1-year)
       └─ RiskDisclaimer (required)
```

### 4.3 Wireframes (mobile-first)
```
STOCK PAGE (mobile)                    SIMULATOR (mobile)
┌────────────────────────┐             ┌────────────────────────┐
│ RELIANCE.NS   [NSE|BSE]│             │ Stock: [RELIANCE.NS ▾] │
│ ₹2,950.40  ▲ +1.2%     │             │ Amount: ₹[ 25,000 ]    │
│ Energy · Sample data?  │             │ (₹5,000)(₹25,000)(₹1L) │
├────────────────────────┤             │ Scenario:              │
│ What's happening?      │             │ (Cons)(Base)(Opt)(Bear)│
│ 3–4 short sentences    │             ├────────────────────────┤
├────────────────────────┤             │ [Weeks|Months|1 Year]  │
│ Mood: ◀──●──▶ Neutral  │             │  ▇ ▇ ▇ ▇ ▇  bar chart  │
├────────────────────────┤             │  ₹25,000 → ₹27,300     │
│ 🟢 Bull case  🔴 Bear  │             │  +9.2%  (≈ +₹2,300)    │
├────────────────────────┤             ├────────────────────────┤
│ P/E · Mkt Cap · 52W    │             │ Why does it look so?   │
├────────────────────────┤             │ narrative...           │
│ Headlines (links)      │             ├────────────────────────┤
│ [Try a what-if →]      │             │ ⚠ Not SEBI advice...   │
└────────────────────────┘             └────────────────────────┘
```
Desktop: two columns (left: summary + bull/bear; right: stats + news); simulator form left, chart right.

### 4.4 Color psychology & accessibility
- **Gain:** green (`#15803D` text / `#DCFCE7` bg). **Loss:** red (`#B91C1C` / `#FEE2E2`). (Indian market convention: green up, red down.)
- **Never rely on color alone:** always add ▲/▼ icons and a +/− sign.
- **Principal bar:** neutral slate/indigo. **Projected bar:** green if ≥ principal, red if below.
- **Sentiment:** Positive = green, Neutral = amber/grey, Cautious = orange (avoid scary red for "cautious" to prevent panic).
- Meet WCAG AA contrast (4.5:1). Touch targets ≥ 44px. Respect `prefers-reduced-motion`. Use semantic HTML, `aria-label`s on charts, and offer a "view as table" toggle under each chart.

### 4.5 Currency & number formatting (`src/lib/format.ts`)
```ts
export const inr = (n: number, d = 0) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR',
    minimumFractionDigits: d, maximumFractionDigits: d }).format(n);   // ₹1,00,000

export const pct = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}%`;

// Market cap: show in Crores / Lakh Crores
export function inrCompact(n: number) {
  const cr = n / 1e7;                       // 1 Crore = 10,000,000
  if (cr >= 1e5) return `₹${(cr / 1e5).toFixed(2)} Lakh Cr`;
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(cr)} Cr`;
}
```
- Amount input: accept digits only, display with `en-IN` grouping while typing, min ₹500, max ₹1,00,00,000 (1 Cr).
- Yahoo returns market cap in raw rupees for `.NS`/`.BO`; verify `currency === 'INR'` and otherwise convert or hide.

### 4.6 Required disclaimer copy (`<RiskDisclaimer/>`)
> **Please read:** This is a learning tool, not investment advice. We are not registered with SEBI as an investment adviser or research analyst. The numbers shown are *hypothetical what-if scenarios* built from past prices and online news. Past performance does not guarantee future results. Stock prices can fall, and you can lose some or all of your money. Please speak to a SEBI-registered adviser before investing real money.

Also: an inline one-liner under every chart ("Imaginary scenario — not a prediction"), and an "About / Methodology" page.

---

## 5. Projection & Risk Calculation Logic

All math lives in `src/lib/projection/*.ts` as pure functions with Vitest tests. No randomness in the MVP (deterministic, explainable); a Monte Carlo upgrade is listed as optional.

### 5.1 Inputs from history
From N years of daily adjusted closes `P_i` (use ≥ 3 years if available; require ≥ 250 trading days or show a "limited history" warning):
- Daily log return: `r_i = ln(P_i / P_{i-1})`
- Mean daily log return: `r̄`; daily std dev: `s` (sample, n−1)
- Annualized log drift: `μ_hist = r̄ × 252`
- Annualized volatility: `σ = s × √252`
- CAGR (for display): `CAGR = (P_end / P_start)^(1/years) − 1`
- Max drawdown (display + narrative): `min over t of (P_t / max_{u≤t} P_u − 1)`

### 5.2 Taming unrealistic history (shrinkage)
A stock that tripled historically should not be projected to triple again. Blend toward a long-run prior:
```
μ_prior  = ln(1 + 0.11)          // ≈ long-run broad Indian equity return assumption, configurable
w        = min(1, years / 10)    // more history → more weight on the stock's own record, capped at 1
μ_shrunk = w × μ_hist + (1 − w) × μ_prior
μ_shrunk = clamp(μ_shrunk, ln(1 − 0.05), ln(1 + 0.25))   // hard bounds: −5% .. +25% per year
```
Constants go in `src/lib/projection/config.ts` and are shown on the Methodology page.

### 5.3 Sentiment weighting
Sentiment score `S ∈ [−1, +1]` (from Gemini or the rule-based fallback). Small, capped nudge:
```
μ_adj = μ_shrunk + S × 0.03       // at most ±3 percentage points per year
σ_adj = σ × (1 + 0.15 × max(0, −S))   // negative news → somewhat more uncertainty
```

### 5.4 Scenario model (lognormal percentiles)
Value of the investment at time `t` (in years, `t = k/52` for week k, `t = m/12` for month m):
```
V(t) = P0 × exp( (μ_adj − σ_adj²/2) × t + z × σ_adj × √t )
```
`z` is the standard-normal quantile that defines the scenario:

| Scenario | z | Meaning (≈ percentile of outcomes) | Extra rule |
|---|---|---|---|
| Conservative | −0.52 | 30th | |
| Base / Moderate | 0 | 50th (median) | |
| Optimistic | +0.84 | 80th | |
| Bearish / Loss | −1.28 | 10th | Also subtract a stress shock (5.5) |

Percentage change: `Δ% = (V(t) / P0 − 1) × 100`. Rupee change: `V(t) − P0`.

Because `z × σ√t` grows with `√t`, the bands fan out over time, which is the point of the visual.

### 5.5 Modelling realistic downside (Bearish scenario)
1. Use `z = −1.28` (10th percentile).
2. **Drawdown stress:** compute `D = max(historical max drawdown, 1.5σ·… )`; simpler rule: `shock = min(0.30, max(0.10, 0.5 × |maxDrawdown|))`. Apply a temporary dip in the weekly path: between weeks 8 and 20 (a configurable window), multiply `V(t)` by `(1 − shock × bump(t))` where `bump` is a smooth 0→1→0 triangular curve over the window, so the chart shows a dip and partial recovery rather than a straight line.
3. Guarantee `V(t) > 0` (stocks can't go below ₹0) and show the "worst realistic" 1-year number in the narrative.
4. The Bearish scenario can still end lower than principal at 1 year; it should usually show a loss for volatile stocks. If the formula produces a gain for a very low-volatility stock, show it truthfully but note "even this 'bad' scenario ended positive because this stock has historically moved less."

### 5.6 Timeframe breakdown
- **Weeks:** 52 points, `k = 1..52`, `t = k/52`.
- **Months:** 12 points, `m = 1..12`, `t = m/12`.
- **1 Year:** single comparison bar (principal vs. `V(1)`) plus all four scenarios side-by-side.
- Multi-stock: split amount equally by default (user can edit weights). Portfolio value = Σ (weight × amount × V_i(t)/P0). For MVP, treat stocks as independent and simply sum; **note in the narrative that real stocks move together, so actual swings can be bigger** (and flag it as a known simplification).
- Ignore brokerage, taxes (STCG/LTCG), and dividends; state this plainly on the Methodology page.

### 5.7 Reference implementation skeleton
```ts
// src/lib/projection/index.ts
export type Scenario = 'conservative' | 'base' | 'optimistic' | 'bearish';
export const Z: Record<Scenario, number> = { conservative: -0.52, base: 0, optimistic: 0.84, bearish: -1.28 };

export function projectValue(p0: number, mu: number, sigma: number, t: number, z: number) {
  return p0 * Math.exp((mu - 0.5 * sigma ** 2) * t + z * sigma * Math.sqrt(t));
}

export function buildSeries(
  p0: number, stats: { mu: number; sigma: number; maxDrawdown: number },
  scenario: Scenario, granularity: 'week' | 'month' | 'year', sentiment = 0,
): ProjectionPoint[] { /* apply 5.2, 5.3, 5.4, 5.5; return {label, t, value, changePct, changeAbs}[] */ }
```
**Unit tests to write:** t=0 returns P0; z=0 and σ=0 gives `P0·e^{μt}`; Bearish ≤ Conservative ≤ Base ≤ Optimistic at every t; values always > 0; weekly(52) ≈ monthly(12) ≈ yearly at t=1; amount formatting in Lakh/Crore.

### 5.8 Plain-English narrative generator
Two layers, so it works without AI:
1. **Template layer** (`narrative.ts`) fills sentences from numbers:
   - Volatility band: σ < 20% "moves fairly gently", 20–35% "has noticeable ups and downs", > 35% "swings a lot".
   - Explain *dips*: "In the past, this stock fell as much as {maxDD}% from a peak. Dips like this are normal, but they can be stressful if you need the money soon."
   - Explain *compounding* (only for 1-year + multi-year mention): "Gains build on earlier gains."
   - Explain *scenario*: "In the {scenario} scenario we assume a {descriptor} year, about {percentile} out of 10 similar years."
   - Always end with: "This is a what-if picture, not a promise."
2. **AI layer (optional, Phase 3):** pass the series + stats to Gemini to rewrite the narrative in friendlier language; validate that any numbers quoted match the computed ones (reject otherwise).

---

## 6. Data Schema & Folder Structure

### 6.1 Directory tree
```
nivesh-explorer/
├─ PROJECT_SPEC.md
├─ .env.local                      # GEMINI_API_KEY (gitignored)
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx
│  │  ├─ page.tsx                  # home
│  │  ├─ stock/[symbol]/page.tsx
│  │  ├─ simulator/page.tsx
│  │  ├─ learn/page.tsx
│  │  ├─ methodology/page.tsx
│  │  └─ api/
│  │     ├─ search/route.ts        # GET ?q=
│  │     ├─ stock/[symbol]/route.ts# GET quote + fundamentals
│  │     ├─ history/[symbol]/route.ts
│  │     ├─ news/[symbol]/route.ts
│  │     ├─ summary/[symbol]/route.ts   # POST/GET AI summary
│  │     └─ projection/route.ts    # POST { symbols, amount, scenario }
│  ├─ components/
│  │  ├─ layout/ (Header, Footer, DisclaimerBanner)
│  │  ├─ stock/  (StockSearch, PriceHeader, StatTile, SentimentMeter, BullBearCards, NewsList)
│  │  ├─ simulator/ (SimulatorForm, AmountInput, ScenarioSelector, TimeframeToggle, ProjectionBarChart, ResultSummary, NarrativeCard)
│  │  └─ ui/ (Tooltip, Badge, Card, Skeleton, ErrorState)
│  ├─ lib/
│  │  ├─ data/ (yahoo.ts, news.ts, normalize.ts, mockLoader.ts)
│  │  ├─ ai/ (gemini.ts, prompts.ts, schemas.ts, ruleBasedSummary.ts)
│  │  ├─ projection/ (config.ts, stats.ts, index.ts, narrative.ts, *.test.ts)
│  │  ├─ cache.ts
│  │  ├─ rateLimit.ts
│  │  ├─ format.ts
│  │  └─ symbols.ts                # normalize/validate tickers
│  ├─ data/mock/                   # RELIANCE.NS.json, TCS.NS.json, ...
│  └─ types/index.ts
└─ vitest.config.ts
```

### 6.2 TypeScript interfaces (`src/types/index.ts`)
```ts
export type Exchange = 'NSE' | 'BSE';
export type Sentiment = 'positive' | 'neutral' | 'cautious';
export type DataSource = 'live' | 'cache' | 'stale' | 'mock';
export interface Meta { source: DataSource; fetchedAt: string; }

export interface StockQuote {
  symbol: string;              // "RELIANCE.NS"
  name: string;                // "Reliance Industries Limited"
  exchange: Exchange;
  currency: 'INR';
  price: number;               // ₹
  changePct: number;
  marketCapInr: number | null; // raw ₹
  peRatio: number | null;
  week52High: number | null;
  week52Low: number | null;
  sector: string | null;
  industry: string | null;
  meta: Meta;
}

export interface NewsItem { title: string; link: string; source: string; publishedAt: string; }

export interface HistoryStats {
  years: number;
  cagrPct: number;
  annualDriftLog: number;      // μ_hist
  annualVolatility: number;    // σ (e.g. 0.24 = 24%)
  maxDrawdown: number;         // e.g. -0.31
  lastClose: number;
}

export interface StockSummary {
  whatsHappening: string;
  bullCase: string[];
  bearCase: string[];
  sentiment: Sentiment;
  sentimentScore: number;      // -1..1
  jargonBuster: { term: string; meaning: string }[];
  generatedBy: 'gemini' | 'rules';
  meta: Meta;
}

export interface ProjectionRequest {
  holdings: { symbol: string; weight: number }[]; // weights sum to 1
  amountInr: number;
  scenario: 'conservative' | 'base' | 'optimistic' | 'bearish';
  granularity: 'week' | 'month' | 'year';
}

export interface ProjectionPoint {
  label: string;               // "Week 12" | "Mar" | "1 Year"
  t: number;                   // years
  principal: number;
  projected: number;
  changeAbs: number;
  changePct: number;
}

export interface ProjectionResult {
  request: ProjectionRequest;
  series: ProjectionPoint[];
  scenarios1Y: Record<string, ProjectionPoint>;   // for compare strip
  assumptions: { mu: number; sigma: number; sentiment: number; shrinkWeight: number };
  narrative: string;
  disclaimer: string;
}
```

### 6.3 Sample JSON (mock: `src/data/mock/RELIANCE.NS.json`)
```json
{
  "quote": {
    "symbol": "RELIANCE.NS", "name": "Reliance Industries Limited", "exchange": "NSE",
    "currency": "INR", "price": 2950.4, "changePct": 1.2,
    "marketCapInr": 19960000000000, "peRatio": 27.5,
    "week52High": 3217.6, "week52Low": 2220.3,
    "sector": "Energy", "industry": "Oil & Gas Refining & Marketing"
  },
  "stats": { "years": 5, "cagrPct": 14.2, "annualDriftLog": 0.13, "annualVolatility": 0.24, "maxDrawdown": -0.31, "lastClose": 2950.4 },
  "news": [
    { "title": "Reliance Retail expands store network ahead of festive season", "link": "https://example.com/1", "source": "Sample Business Daily", "publishedAt": "2026-11-28T08:30:00+05:30" }
  ],
  "summary": {
    "whatsHappening": "Reliance is a large Indian company with businesses in oil, telecom (Jio) and retail. Recent news is mostly about retail expansion. The share price is near the middle of its yearly range.",
    "bullCase": ["Multiple businesses can help when one slows down", "Retail and telecom keep adding customers"],
    "bearCase": ["Oil prices can swing profits", "Large size can limit how fast it grows"],
    "sentiment": "neutral", "sentimentScore": 0.1, "jargonBuster": [{ "term": "Market cap", "meaning": "The total price of all the company's shares together." }],
    "generatedBy": "rules"
  }
}
```
(Mock numbers are illustrative placeholders, not real quotes; label them "Sample data" in the UI.)

### 6.4 API contracts (all return `{ data, meta }` or `{ error: { code, message } }`)
| Route | Input | Output |
|---|---|---|
| `GET /api/search?q=reli` | q (≥2 chars) | `{ symbol, name, exchange }[]` |
| `GET /api/stock/RELIANCE.NS` | symbol (validated: `/^[A-Z0-9&\-]{1,20}\.(NS\|BO)$/`) | `StockQuote` |
| `GET /api/history/RELIANCE.NS` | | `HistoryStats` |
| `GET /api/news/RELIANCE.NS` | | `NewsItem[]` |
| `GET /api/summary/RELIANCE.NS` | | `StockSummary` |
| `POST /api/projection` | `ProjectionRequest` (Zod-validated) | `ProjectionResult` |

Validate and reject bad input with 400; never pass raw user input into URLs or prompts unvalidated; cap holdings at 5 and amount between ₹500 and ₹1 Cr.

---

## 7. Phased MVP Roadmap

### Phase 1 — UI + Recharts with mock NSE data (no network)
- [ ] Scaffold Next.js + TS + Tailwind; add Recharts, Zod, Vitest.
- [ ] Implement `format.ts` (₹, Lakh/Crore, %) with tests.
- [ ] Create mock JSON for ≥10 NSE stocks; `mockLoader.ts`.
- [ ] Build layout, `DisclaimerBanner`, `RiskDisclaimer`, Footer.
- [ ] Home page with `StockSearch` (searches mock list) and popular chips.
- [ ] Stock page with all cards (summary, sentiment meter, bull/bear, stats with tooltips, headlines).
- [ ] Implement `projection/` math + unit tests (5.7 checklist).
- [ ] Simulator page: form, scenario selector, Weeks/Months/1-Year toggle, `ProjectionBarChart` (principal vs. projected bars, ±% labels, green/red), table view, template-based narrative.
- [ ] Responsive check at 360px, 768px, 1280px; keyboard + screen-reader pass.
- **Done when:** the whole flow works offline from mock data and all tests pass.

### Phase 2 — Live data with caching (`yahoo-finance2`, `rss-parser`)
- [ ] `lib/cache.ts` (TTL, stale-on-error) + tests.
- [ ] `lib/data/yahoo.ts`: search, quote, quoteSummary, history → normalized types; compute `HistoryStats`.
- [ ] `lib/data/news.ts`: Google News RSS via `rss-parser`, de-dupe, top 10.
- [ ] Build API routes (Section 6.4) with Zod validation and the fallback chain *cache → live → stale → mock*.
- [ ] Add `DataSourceBadge`; loading skeletons; friendly error states ("Couldn't reach market data; showing sample data").
- [ ] Rule-based sentiment + summary (3.6) so the page is useful without AI.
- [ ] Add NSE/BSE toggle; handle missing P/E, delisted/renamed tickers, and symbols with too little history.
- [ ] Deploy to Vercel Hobby; confirm that Yahoo calls work from Vercel's servers (they can be blocked/rate-limited — if so, rely on mock fallback and cache headers).
- **Done when:** searching `TCS.NS` shows live ₹ data, headlines and a simulator driven by real volatility; killing the network falls back gracefully.

### Phase 3 — Gemini plain-English summarizer
- [ ] `lib/ai/gemini.ts` + `prompts.ts` + Zod schema for the response.
- [ ] `/api/summary/[symbol]` with 60-min cache, per-IP rate limit, retry-once, then rule-based fallback.
- [ ] Prompt-safety: headlines as quoted data; ban advice words; post-check output for forbidden terms ("buy", "sell", "guaranteed", "sure-shot") and regenerate or fall back.
- [ ] Optional AI-rewritten simulator narrative with numeric consistency check.
- [ ] `generatedBy` badge: "AI-written summary — may contain mistakes".
- [ ] Methodology + Learn (glossary) pages.
- **Done when:** summaries read like a friendly explainer, never give advice, and the app still works when the Gemini key is missing or the quota is exhausted.

### Optional Phase 4 (later)
Monte Carlo fan chart (percentile bands), correlation between multiple stocks, SIP (monthly investment) mode, compare with Nifty 50 (`^NSEI`) and Sensex (`^BSESN`), dark mode, PWA.

---

## Appendix A — Known risks & mitigations
| Risk | Mitigation |
|---|---|
| Yahoo's unofficial API breaks or throttles | Single adapter file, cache, stale-on-error, mock fallback |
| Gemini free quota / model rename | Model name in config, rule-based fallback, rate limiting |
| Users read projections as promises | Disclaimers everywhere, "what-if" wording, shrinkage + capped sentiment, Methodology page |
| Misleading AI text | Strict prompt, Zod validation, banned-word check, "AI-written" badge |
| Google News RSS terms | Show only headline + link + source; personal, non-commercial use |
| Vercel Hobby limits (personal use only; function timeouts) | Keep routes light, cache aggressively |

## Appendix B — Definition of Done (whole project)
- All amounts display with `en-IN` formatting; market cap in Cr / Lakh Cr.
- Disclaimer visible on every stock and simulator view.
- Projection math fully unit-tested; scenario ordering invariant holds.
- App stays usable (mock data) with no network and no API keys.
- Lighthouse accessibility ≥ 90 on mobile.
- No secrets in the repo; `.env.local` gitignored.
