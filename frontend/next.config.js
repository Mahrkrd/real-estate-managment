/** @type {import('next').NextConfig} */
// Allow self-signed certs in dev (Herd uses a local CA for *.test domains)
if (process.env.NODE_ENV !== 'production') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
}

const nextConfig = {
  images: {
    domains: ['localhost', 'example.com', 'images.unsplash.com', 'real-estate-managment.test'],
  },
  async rewrites() {
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://real-estate-managment.test';
    return [
      {
        source: '/backend-api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
      {
        source: '/sanctum/:path*',
        destination: `${backendUrl}/sanctum/:path*`,
      },
    ];
  },
}

module.exports = nextConfig