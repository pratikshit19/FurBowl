/** @type {import('next').NextConfig} */
const nextConfig = {
  // Vercel handles its own build tracing; keep standalone only for Docker/custom servers
  ...(process.env.VERCEL ? {} : { output: 'standalone' }),
  async rewrites() {
    const backendOrigin =
      process.env.BACKEND_ORIGIN ||
      (process.env.VERCEL
        ? 'https://furbowl.onrender.com'
        : process.env.NODE_ENV === 'development'
          ? 'http://127.0.0.1:5000'
          : '');
    if (!backendOrigin) return [];
    const normalizedOrigin = backendOrigin.replace(/\/+$/, '');
    return [
      {
        source: '/api/:path*',
        destination: `${normalizedOrigin}/api/:path*`,
      },
    ];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
    formats: ['image/webp'],
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
};

export default nextConfig;
