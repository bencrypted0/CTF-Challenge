/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Allow connecting to backend container
  async rewrites() {
    return [
      {
        source: '/ws/:path*',
        destination: 'http://backend:8000/ws/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
