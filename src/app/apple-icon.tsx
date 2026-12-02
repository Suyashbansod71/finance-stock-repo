import { ImageResponse } from 'next/og';
import { iconDataUri } from '@/lib/brand';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  // iOS rounds the corners itself, so draw a full-bleed square
  return new ImageResponse(<img src={iconDataUri(0)} width={180} height={180} alt="" />, size);
}
