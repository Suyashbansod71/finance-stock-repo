import { ImageResponse } from 'next/og';
import { iconDataUri } from '@/lib/brand';

export function GET(req: Request) {
  const s = Number(new URL(req.url).searchParams.get('size'));
  const size = s === 192 ? 192 : 512;
  // eslint-disable-next-line @next/next/no-img-element
  return new ImageResponse(<img src={iconDataUri(0)} width={size} height={size} alt="" />, { width: size, height: size });
}
