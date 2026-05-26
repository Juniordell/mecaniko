import { createRequire } from 'node:module'

/** @type {import('next').NextConfig} */
const nextConfig = {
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

const hasSentryDsn = Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN)
const require = createRequire(import.meta.url)

const config = hasSentryDsn
  ? require('@sentry/nextjs').withSentryConfig(nextConfig, {
      silent: true,
      disableLogger: true,
      sourcemaps: { disable: true },
      autoInstrumentServerFunctions: false,
      autoInstrumentMiddleware: false,
    })
  : nextConfig

export default config
