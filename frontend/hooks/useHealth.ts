'use client'

import { useEffect, useState } from 'react'

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')
const POLL_MS = 30_000

export type HealthState = 'unknown' | 'ok' | 'degraded' | 'offline'

interface HealthResp {
  status: 'ok' | 'degraded'
  db: { ok: boolean; latency_ms: number | null }
}

/**
 * Polls /health every 30s. Returns the current state and last-seen timestamp.
 * 'offline' = network/CORS error; 'degraded' = API up but DB ping failed.
 */
export function useHealth(): { state: HealthState; lastSeen: Date | null } {
  const [state, setState] = useState<HealthState>('unknown')
  const [lastSeen, setLastSeen] = useState<Date | null>(null)

  useEffect(() => {
    let cancelled = false
    const tick = async () => {
      try {
        const resp = await fetch(`${API_URL}/health`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        })
        if (cancelled) return
        if (!resp.ok) {
          setState('degraded')
          return
        }
        const data = (await resp.json()) as HealthResp
        setState(data.status === 'ok' && data.db.ok ? 'ok' : 'degraded')
        setLastSeen(new Date())
      } catch {
        if (!cancelled) setState('offline')
      }
    }
    tick()
    const id = setInterval(tick, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [])

  return { state, lastSeen }
}
