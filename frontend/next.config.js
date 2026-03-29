/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['localhost', 'example.com', 'images.unsplash.com', 'real-estate-managment.test'],
  },
  async rewrites() {
    // Use Herd's internal HTTP port (60) for the dev proxy.
    // Port 80 redirects to HTTPS, and Node.js v24 can't verify Herd's local CA cert
    // over HTTPS — so we bypass SSL entirely for the local proxy.
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://real-estate-managment.test:60';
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