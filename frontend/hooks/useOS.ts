'use client'

import { useEffect, useRef, useState } from 'react'
import type { OrdemServico } from '@/lib/types'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'
const API_KEY = process.env.NEXT_PUBLIC_API_KEY ?? 'pilot-secret-key'

export function useOS(osId: string | null) {
  const [os, setOS] = useState<OrdemServico | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchOS = async () => {
    if (!osId) return
    try {
      const resp = await fetch(`${API_URL}/api/os/${osId}`, {
        headers: { Authorization: `Bearer ${API_KEY}` },
      })
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
      const data: OrdemServico = await resp.json()
      setOS(data)
      // Stop polling once AI description is ready
      if (data.descricao_estruturada !== null && intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    } catch (err) {
      setError(String(err))
    }
  }

  useEffect(() => {
    if (!osId) return
    setLoading(true)
    fetchOS().finally(() => setLoading(false))
    // Poll every 3 seconds while descricao_estruturada is null
    intervalRef.current = setInterval(fetchOS, 3000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [osId])

  return { os, loading, error, refetch: fetchOS }
}
