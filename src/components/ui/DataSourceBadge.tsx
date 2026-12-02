import type { DataSource } from '@/types';
import { Badge } from '.';

export function DataSourceBadge({ source }: { source: DataSource }) {
  if (source === 'mock') return <Badge tone="amber">Sample data</Badge>;
  if (source === 'stale') return <Badge tone="orange">Older saved data</Badge>;
  if (source === 'cache') return <Badge tone="slate">Recently saved</Badge>;
  return <Badge tone="green">Live</Badge>;
}
