import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
    localPatterns: [{ pathname: '/**' }, { pathname: '/api/v1/media/**' }],
    formats: ['image/avif', 'image/webp'],
    qualities: [50, 75],
  },
  async rewrites() {
    const api = process.env.API_INTERNAL_URL || 'http://127.0.0.1:3001';
    return [{ source: '/api/:path*', destination: `${api}/api/:path*` }];
  },
};

export default nextConfig;
