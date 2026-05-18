'use client'

import * as Sentry from '@sentry/nextjs'
import { useEffect } from 'react'

// Replaces the root layout when an error is thrown while rendering it
// (the one boundary error.tsx files cannot catch). Must render its own
// <html>/<body>. Reports to Sentry; in dev with no DSN this is a no-op.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="pt-BR">
      <body className="min-h-screen grid place-items-center bg-bg text-ink-12 p-6">
        <div className="text-center max-w-md">
          <h1 className="text-h2 font-bold">Algo deu errado</h1>
          <p className="text-body text-ink-7 mt-2">
            Tivemos um problema inesperado. Nossa equipe foi notificada.
          </p>
          <button onClick={reset} className="btn btn--primary mt-6">
            Tentar novamente
          </button>
        </div>
      </body>
    </html>
  )
}
