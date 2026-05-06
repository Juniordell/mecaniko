'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { OrdemServico, OSStatus } from '@/lib/types'
import { getOSList } from '@/lib/api'
import { OSCard } from '@/components/os/OSCard'
import { StatusBadge } from '@/components/os/StatusBadge'
import { Spinner } from '@/components/primitives/Spinner'
import { KanbanBoard } from '@/components/os/KanbanBoard'

const VIEW_KEY = 'mecaniko_os_view'
type View = 'board' | 'list'

const TABS: { label: string; status: OSStatus | 'all' }[] = [
  { label: 'Todas', status: 'all' },
  { label: 'Rascunho', status: 'rascunho' },
  { label: 'Em andamento', status: 'em_andamento' },
  { label: 'Concluídas', status: 'concluida' },
]

export default function OSListPage() {
  const [orders, setOrders] = useState<OrdemServico[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<OSStatus | 'all'>('all')
  const [view, setView] = useState<View>('board')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(VIEW_KEY)
      if (saved === 'board' || saved === 'list') {
        setView(saved)
      } else {
        // No saved preference: default to list on narrow screens, board on desktop
        const isDesktop = window.matchMedia('(min-width: 768px)').matches
        setView(isDesktop ? 'board' : 'list')
      }
    }
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(VIEW_KEY, view)
    }
  }, [view])

  useEffect(() => {
    getOSList()
      .then(setOrders)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  const matchesSearch = (o: OrdemServico) => {
    if (!search.trim()) return true
    const q = search.toLowerCase().trim()
    return (
      o.numero.toLowerCase().includes(q) ||
      (o.cliente_nome ?? '').toLowerCase().includes(q) ||
      (o.veiculo_placa ?? '').toLowerCase().replace('-', '').includes(q.replace('-', '')) ||
      (o.descricao_estruturada ?? '').toLowerCase().includes(q)
    )
  }

  const filteredBoard = orders.filter(matchesSearch)
  const filteredList =
    tab === 'all'
      ? filteredBoard
      : filteredBoard.filter((o) => o.status === tab)

  const totalAberto = orders.reduce((s, o) => s + Number(o.total), 0)
  const counts = Object.fromEntries(
    TABS.map(({ status }) => [
      status,
      status === 'all'
        ? filteredBoard.length
        : filteredBoard.filter((o) => o.status === status).length,
    ]),
  )

  return (
    <div className="p-4 md:p-7 md:h-full md:flex md:flex-col md:overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-5 md:shrink-0">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Workflow</h1>
          <p className="text-[13px] text-mute mt-1">
            {orders.length} OS ativas · R${' '}
            {totalAberto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} em aberto
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* View toggle */}
          <div className="hidden md:flex items-center bg-surface-2 border border-line rounded-md p-0.5">
            <button
              onClick={() => setView('board')}
              className={`flex items-center gap-1.5 px-3 h-8 text-[12px] font-medium rounded transition-all ${
                view === 'board'
                  ? 'bg-surface text-gunmetal shadow-sm'
                  : 'text-mute hover:text-gunmetal'
              }`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="9" />
                <rect x="14" y="3" width="7" height="5" />
                <rect x="14" y="12" width="7" height="9" />
                <rect x="3" y="16" width="7" height="5" />
              </svg>
              Board
            </button>
            <button
              onClick={() => setView('list')}
              className={`flex items-center gap-1.5 px-3 h-8 text-[12px] font-medium rounded transition-all ${
                view === 'list'
                  ? 'bg-surface text-gunmetal shadow-sm'
                  : 'text-mute hover:text-gunmetal'
              }`}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
              Lista
            </button>
          </div>

          <Link
            href="/os/novo"
            className="flex items-center gap-1.5 h-9 px-3.5 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <line x1="8" y1="3" x2="8" y2="13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="3" y1="8" x2="13" y2="8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Nova OS
          </Link>
        </div>
      </div>

      {/* Search + filters bar */}
      <div className="flex items-center gap-2 mb-5 flex-wrap md:shrink-0">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] max-w-md h-9 px-3 border border-line bg-surface rounded-md text-[13px] focus-within:border-gunmetal/40 transition-colors">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-mute shrink-0">
            <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4" />
            <line x1="9.2" y1="9.2" x2="12" y2="12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            placeholder={view === 'board' ? 'Buscar nesta workflow…' : 'Buscar OS…'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent outline-none text-gunmetal placeholder:text-mute min-w-0"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="shrink-0 text-faint hover:text-mute text-base leading-none transition-colors"
            >
              ×
            </button>
          )}
        </div>

        <button className="flex items-center gap-1.5 h-9 px-3 border border-line bg-surface text-gunmetal text-[13px] font-medium rounded-md hover:border-gunmetal transition-colors">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          Filtros
        </button>

        <span className="ml-auto text-[12px] text-faint hidden md:block">Atualizado agora</span>
      </div>

      {loading && <div className="pt-8"><Spinner /></div>}
      {error && <p className="pt-4 text-sm text-red-500">Erro: {error}</p>}

      {/* Board view */}
      {!loading && !error && view === 'board' && (
        <div className="md:flex-1 md:min-h-0 md:overflow-hidden">
          <KanbanBoard orders={filteredBoard} />
        </div>
      )}

      {/* List view */}
      {!loading && !error && view === 'list' && (
        <div className="md:flex-1 md:min-h-0 md:overflow-y-auto">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-line overflow-x-auto">
            {TABS.map(({ label, status }) => (
              <button
                key={status}
                onClick={() => setTab(status)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
                  tab === status
                    ? 'text-gunmetal border-gunmetal'
                    : 'text-mute border-transparent hover:text-gunmetal'
                }`}
              >
                {label}
                <span
                  className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${
                    tab === status ? 'bg-gunmetal text-white' : 'bg-surface-2 text-mute'
                  }`}
                >
                  {counts[status]}
                </span>
              </button>
            ))}
          </div>

          {filteredList.length === 0 && (
            <div className="text-center py-16 text-mute text-[13px]">Nenhuma OS.</div>
          )}

          {/* Desktop table */}
          {filteredList.length > 0 && (
            <div className="hidden md:block bg-surface border border-line rounded-lg overflow-hidden mt-4">
              <div
                className="grid text-[11px] uppercase tracking-widest font-semibold text-mute bg-surface-2 px-4 py-2.5"
                style={{ gridTemplateColumns: '110px 1.2fr 1fr 160px 100px 100px' }}
              >
                <span>OS</span>
                <span>Cliente · veículo</span>
                <span>Descrição</span>
                <span>Status</span>
                <span>Data</span>
                <span className="text-right">Valor</span>
              </div>
              {filteredList.map((o) => (
                <Link
                  key={o.id}
                  href={`/os/${o.id}`}
                  className="grid items-center px-4 py-3.5 border-t border-line-soft hover:bg-bg transition-colors"
                  style={{ gridTemplateColumns: '110px 1.2fr 1fr 160px 100px 100px' }}
                >
                  <span className="font-mono text-[13px] text-gunmetal font-medium">{o.numero}</span>
                  <span>
                    <div className="text-[13px] text-gunmetal font-medium truncate">
                      {o.cliente_nome ?? '—'}
                    </div>
                    <div className="text-[12px] text-mute font-mono truncate">
                      {o.veiculo_placa ?? ''}
                    </div>
                  </span>
                  <span className="text-[13px] text-body truncate pr-4">
                    {o.descricao_estruturada ?? '—'}
                  </span>
                  <span><StatusBadge status={o.status} /></span>
                  <span className="font-mono text-[12px] text-mute">
                    {new Date(o.criado_em).toLocaleDateString('pt-BR')}
                  </span>
                  <span className="font-mono text-[13px] text-gunmetal font-semibold text-right">
                    R$ {Number(o.total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {/* Mobile cards */}
          <div className="md:hidden mt-4 space-y-2.5">
            {filteredList.map((os) => (
              <OSCard key={os.id} os={os} />
            ))}
          </div>
        </div>
      )}

      {/* Mobile FAB */}
      <Link
        href="/os/novo"
        className="md:hidden fixed bottom-20 right-4 flex items-center justify-center w-14 h-14 bg-gunmetal text-white text-2xl rounded-full shadow-xl hover:bg-black transition-colors z-40"
      >
        +
      </Link>
    </div>
  )
}
