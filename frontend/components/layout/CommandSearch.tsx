'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { getOSList, getClientes } from '@/lib/api'
import type { OrdemServico, ClienteListItem } from '@/lib/types'
import { fmtPhone } from '@/components/primitives/Design'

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
  const [os, setOs] = useState<OrdemServico[]>([])
  const [clientes, setClientes] = useState<ClienteListItem[]>([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const loadData = async () => {
    if (os.length > 0 || loading) return
    setLoading(true)
    try {
      const [osList, clientesList] = await Promise.all([getOSList(), getClientes()])
      setOs(osList)
      setClientes(clientesList)
    } catch { /* silent */ } finally {
      setLoading(false)
    }
  }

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

  const handleSelect = (href: string) => {
    router.push(href)
    setOpen(false)
    setQuery('')
  }

  return (
    <div className="relative flex-1 flex justify-center" style={{ maxWidth: 380, margin: '0 auto' }}>
      <div className="topbar__cmd" style={{ width: '100%' }}>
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
          onFocus={() => { setOpen(true); loadData() }}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        />
        {query ? (
          <button
            onClick={() => setQuery('')}
            className="shrink-0 text-faint hover:text-mute text-base leading-none transition-colors"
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
          className="absolute top-full mt-1.5 left-0 w-80 bg-surface border border-line rounded-xl shadow-lg overflow-hidden z-50"
        >
          {loading ? (
            <div className="px-4 py-3 text-[12px] text-mute">Carregando…</div>
          ) : !hasResults ? (
            <div className="px-4 py-3 text-[12px] text-mute">
              Nenhum resultado para &ldquo;{query}&rdquo;
            </div>
          ) : (
            <>
              {filteredOS.length > 0 && (
                <div>
                  <p className="px-3 pt-3 pb-1 text-[10px] font-semibold text-faint uppercase tracking-widest">
                    Ordens de Serviço
                  </p>
                  {filteredOS.map((o) => (
                    <button
                      key={o.id}
                      onClick={() => handleSelect(`/os/${o.id}`)}
                      className="w-full text-left px-3 py-2.5 hover:bg-surface-2 transition-colors flex items-center gap-3"
                    >
                      <span className="font-mono text-[11px] text-faint shrink-0 w-16">{o.numero}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] text-gunmetal font-medium truncate">
                          {o.cliente_nome ?? 'Cliente desconhecido'}
                        </p>
                        <p className="text-[11px] text-faint">
                          {o.veiculo_placa ?? '—'} · {STATUS_LABEL[o.status] ?? o.status}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {filteredClientes.length > 0 && (
                <div className={filteredOS.length > 0 ? 'border-t border-line-soft' : ''}>
                  <p className="px-3 pt-3 pb-1 text-[10px] font-semibold text-faint uppercase tracking-widest">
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
                        <div className="w-7 h-7 rounded-full bg-gunmetal text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] text-gunmetal font-medium truncate">{c.nome}</p>
                          <p className="text-[11px] text-faint font-mono">{fmtPhone(c.telefone)}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
