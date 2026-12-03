/** @type {import('next').NextConfig} */
// En local el proxy apunta al backend en 127.0.0.1; en despliegue se define
// API_PROXY_TARGET para no embeber hosts en el repositorio.
const API_PROXY_TARGET = process.env.API_PROXY_TARGET || 'http://127.0.0.1:5000';

const nextConfig = {
  // No generar AGENTS.md de Next en el repositorio.
  agentRules: false,
  turbopack: { root: __dirname },
  reactStrictMode: true,
  images: {
    domains: ['localhost', 'saludclick.com'],
    formats: ['image/webp', 'image/avif'],
  },
  compress: true,
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${API_PROXY_TARGET}/api/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${API_PROXY_TARGET}/uploads/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
