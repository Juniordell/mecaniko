'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useOSList, useClientes } from '@/lib/cache'
import { fmtPhone } from '@/components/primitives/Design'
import { SkeletonPanelRows } from '@/components/primitives/Skeleton'

const STATUS_LABEL: Record<string, string> = {
  rascunho: 'Rascunho',
  aguardando_aprovacao: 'Aguardando',
  aprovada: 'Aprovada',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  pago: 'Pago',
  cancelada: 'Cancelada',
}

export function CommandSearch() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  // Cached fetches — AppLayout already populates these on mount, so the
  // command palette is instantly searchable on focus.
  const { data: os = [], isLoading: osLoading } = useOSList()
  const { data: clientes = [], isLoading: cliLoading } = useClientes()
  const loading = osLoading || cliLoading
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const q = query.toLowerCase().trim()

  const filteredOS = q.length >= 1
    ? os.filter((o) =>
        o.numero.toLowerCase().includes(q) ||
        (o.cliente_nome ?? '').toLowerCase().includes(q) ||
        (o.veiculo_placa ?? '').toLowerCase().replace('-', '').includes(q.replace('-', ''))
      ).slice(0, 5)
    : []

  const filteredClientes = q.length >= 1
    ? clientes.filter((c) =>
        c.nome.toLowerCase().includes(q) ||
        c.telefone.replace(/\D/g, '').includes(q.replace(/\D/g, ''))
      ).slice(0, 4)
    : []

  const hasResults = filteredOS.length > 0 || filteredClientes.length > 0
  const showPanel = open && q.length >= 1

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        !panelRef.current?.contains(e.target as Node) &&
        !inputRef.current?.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    const focus = () => {
      inputRef.current?.focus()
      setOpen(true)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mecaniko:focus-command', focus)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mecaniko:focus-command', focus)
    }
  }, [])

  const handleSelect = (href: string) => {
    router.push(href)
    setOpen(false)
    setQuery('')
  }

  return (
    <div className="relative flex-1 flex justify-center max-w-[440px] mx-auto">
      <div className="topbar__cmd w-full">
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" className="shrink-0">
          <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4" />
          <line x1="9.2" y1="9.2" x2="12" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          placeholder="Buscar OS, cliente, placa, peça…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        />
        {query ? (
          <button
            onClick={() => setQuery('')}
            aria-label="Limpar busca"
            className="shrink-0 text-ink-7 hover:text-ink-11 text-base leading-none transition-colors"
            style={{ background: 'transparent', border: 0, cursor: 'pointer' }}
          >
            ×
          </button>
        ) : (
          <span className="topbar__cmd-kbd">⌘K</span>
        )}
      </div>

      {showPanel && (
        <div
          ref={panelRef}
          className="absolute top-full mt-2 left-0 w-80 bg-surface border border-line rounded-mk-lg shadow-mk-lg overflow-hidden z-50"
        >
          {loading ? (
            <div aria-busy="true" aria-label="Carregando resultados">
              <SkeletonPanelRows rows={3} />
            </div>
          ) : !hasResults ? (
            <div className="px-4 py-3 text-caption text-ink-7">
              Nenhum resultado para &ldquo;{query}&rdquo;
            </div>
          ) : (
            <>
              {filteredOS.length > 0 && (
                <div>
                  <p className="px-3 pt-3 pb-1 text-meta font-semibold text-ink-7 uppercase">
                    Ordens de Serviço
                  </p>
                  {filteredOS.map((o) => (
                    <button
                      key={o.id}
                      onClick={() => handleSelect(`/os/${o.id}`)}
                      className="w-full text-left px-3 py-2.5 hover:bg-surface-2 transition-colors flex items-center gap-3"
                    >
                      <span className="font-mono text-micro text-ink-7 shrink-0 w-16">{o.numero}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-body text-ink-12 font-medium truncate">
                          {o.cliente_nome ?? 'Cliente desconhecido'}
                        </p>
                        <p className="text-micro text-ink-7">
                          {o.veiculo_placa ?? '—'} · {STATUS_LABEL[o.status] ?? o.status}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {filteredClientes.length > 0 && (
                <div className={filteredOS.length > 0 ? 'border-t border-line-soft' : ''}>
                  <p className="px-3 pt-3 pb-1 text-meta font-semibold text-ink-7 uppercase">
                    Clientes
                  </p>
                  {filteredClientes.map((c) => {
                    const initials = c.nome.split(' ').map((p) => p[0]).slice(0, 2).join('')
                    return (
                      <button
                        key={c.id}
                        onClick={() => handleSelect(`/clientes/${c.id}`)}
                        className="w-full text-left px-3 py-2.5 hover:bg-surface-2 transition-colors flex items-center gap-3"
                      >
                        <div className="w-7 h-control-sm rounded-full bg-ink-12 text-white flex items-center justify-center text-meta font-bold shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-body text-ink-12 font-medium truncate">{c.nome}</p>
                          <p className="text-micro text-ink-7 font-mono">{fmtPhone(c.telefone)}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </>
          )}
          <div className="px-4 py-2 text-meta text-ink-7 border-t border-line-soft bg-surface-2 flex items-center justify-between gap-2">
            <span>Esc fecha</span>
            <span className="flex items-center gap-1">
              <kbd className="font-mono text-meta px-1 py-0.5 bg-surface border border-line rounded-mk-sm">?</kbd>
              <span>atalhos</span>
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
