/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/maplibre-gl-worker.mjs',
        headers: [
          { key: 'Content-Type', value: 'text/javascript; charset=utf-8' },
        ],
      },
    ]
  },
}

export default nextConfig
