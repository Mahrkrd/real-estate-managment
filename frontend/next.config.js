/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['localhost', 'example.com', 'images.unsplash.com', 'real-estate-managment.test'],
  },
  async rewrites() {
    // Backend URL — set NEXT_PUBLIC_BACKEND_URL in frontend/.env.local
    // Default: PHP built-in server started with `php -S 127.0.0.1:8080 -t public`
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:8080';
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