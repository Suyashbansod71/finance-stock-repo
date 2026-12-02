import { ImageResponse } from 'next/og';
import { iconDataUri } from '@/lib/brand';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(<img src={iconDataUri(14)} width={512} height={512} alt="" />, size);
}
