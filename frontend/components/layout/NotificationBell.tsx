'use client'

import { useState, useEffect, useRef } from 'react'
import { useDashboard } from '@/lib/cache'
import { SkeletonPanelRows } from '@/components/primitives/Skeleton'

function urgencyClass(dias: number) {
  if (dias <= 7) return 'text-red'
  if (dias <= 30) return 'text-accent-deep'
  return 'text-ink-7'
}

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const { data: dashData, isLoading: loading } = useDashboard()
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const retornos = dashData?.proximos_retornos ?? []
  const deduped = retornos.reduce<typeof retornos>((acc, r) => {
    const key = `${r.cliente_nome}|${r.veiculo_descricao}`
    if (!acc.find((a) => `${a.cliente_nome}|${a.veiculo_descricao}` === key)) acc.push(r)
    return acc
  }, [])

  const urgentCount = deduped.filter((r) => r.dias_restantes <= 30).length

  const handleToggle = () => setOpen((v) => !v)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        !panelRef.current?.contains(e.target as Node) &&
        !buttonRef.current?.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        onClick={handleToggle}
        aria-label="Notificações"
        className="relative w-9 h-control-lg flex items-center justify-center rounded-mk-md hover:bg-surface-2 border border-transparent hover:border-line transition-colors text-ink-7 hover:text-ink-12"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {urgentCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red border border-surface" />
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          className="absolute top-full mt-2 right-0 w-72 bg-surface border border-line rounded-mk-lg shadow-mk-lg overflow-hidden z-50"
        >
          <div className="px-4 py-3 border-b border-line-soft flex items-center justify-between">
            <p className="text-body font-semibold text-ink-12">Próximos retornos</p>
            {urgentCount > 0 && (
              <span className="text-micro text-accent-deep font-medium">{urgentCount} em breve</span>
            )}
          </div>

          {loading ? (
            <div aria-busy="true" aria-label="Carregando retornos">
              <SkeletonPanelRows rows={3} />
            </div>
          ) : deduped.length === 0 ? (
            <div className="px-4 py-5 text-center">
              <p className="text-caption text-ink-7">Nenhum retorno agendado</p>
            </div>
          ) : (
            <div className="divide-y divide-line-soft max-h-64 overflow-y-auto">
              {deduped.map((r, i) => (
                <div key={i} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-body text-ink-12 font-medium truncate">{r.cliente_nome}</p>
                    <p className="text-micro text-ink-7 truncate">{r.veiculo_descricao}</p>
                  </div>
                  <span className={`shrink-0 text-caption font-mono font-semibold ${urgencyClass(r.dias_restantes)}`}>
                    {r.dias_restantes}d
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
