import Parser from 'rss-parser';
import type { NewsItem } from '@/types';

const parser = new Parser({ timeout: 8000 });

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export async function fetchNews(companyName: string): Promise<NewsItem[]> {
  const q = `${companyName.replace(/\b(limited|ltd\.?)\b/i, '').trim()} stock`;
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`;
  const feed = await parser.parseURL(url);
  const seen = new Set<string>();
  const out: NewsItem[] = [];
  for (const it of feed.items) {
    if (!it.title || !it.link) continue;
    const key = norm(it.title);
    if (seen.has(key)) continue;
    seen.add(key);
    const raw = it as unknown as { source?: string };
    const source = typeof raw.source === 'string' ? raw.source : it.title.split(' - ').pop() ?? 'News';
    out.push({
      title: it.title.replace(/\s+-\s+[^-]+$/, ''),
      link: it.link,
      source,
      publishedAt: it.isoDate ?? new Date().toISOString(),
    });
  }
  return out
    .sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt))
    .slice(0, 10);
}
