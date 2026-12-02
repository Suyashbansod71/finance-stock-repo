import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Allow opening the dev server from a phone on the same Wi-Fi
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.16.*.*', '*.local', '*.trycloudflare.com'],
};

export default nextConfig;
