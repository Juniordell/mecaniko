import { withSentryConfig } from '@sentry/nextjs'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  async rewrites() {
    // Proxy /api/* to FastAPI. Set FASTAPI_URL in .env.local to override.
    const fastapiUrl = process.env.FASTAPI_URL ?? 'http://localhost:8000'
    return [
      {
        source: '/api/:path*',
        destination: `${fastapiUrl}/:path*`,
      },
    ]
  },
}

export default withSentryConfig(nextConfig, {
  silent: true,
  disableLogger: true,
  sourcemaps: { disable: true },
  autoInstrumentServerFunctions: false,
  autoInstrumentMiddleware: false,
})
