import { iconSvg } from '@/lib/brand';

export function Logo({ className = 'size-9' }: { className?: string }) {
  return <span aria-hidden className={`inline-block shrink-0 ${className}`} dangerouslySetInnerHTML={{ __html: iconSvg(16) }} />;
}
