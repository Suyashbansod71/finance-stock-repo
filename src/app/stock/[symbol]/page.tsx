import { notFound } from 'next/navigation';
import { StockView } from '@/components/stock/StockView';
import { normalizeSymbol } from '@/lib/symbols';

export default async function StockPage({ params }: { params: Promise<{ symbol: string }> }) {
  const symbol = normalizeSymbol((await params).symbol);
  if (!symbol) notFound();
  return <StockView key={symbol} symbol={symbol} />;
}
