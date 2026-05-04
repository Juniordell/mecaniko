'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { OrdemServico, OSStatus } from '@/lib/types'
import { getOSList } from '@/lib/api'
import { OSCard } from '@/components/os/OSCard'
import { StatusBadge } from '@/components/os/StatusBadge'
import { Spinner } from '@/components/primitives/Spinner'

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

  useEffect(() => {
    getOSList()
      .then(setOrders)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  const filtered = tab === 'all' ? orders : orders.filter((o) => o.status === tab)
  const totalAberto = orders.reduce((s, o) => s + Number(o.total), 0)
  const counts = Object.fromEntries(
    TABS.map(({ status }) => [status, status === 'all' ? orders.length : orders.filter((o) => o.status === status).length])
  )

  return (
    <div className="p-4 md:p-7">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Ordens de Serviço</h1>
          <p className="text-[13px] text-mute mt-1">
            {orders.length} OS ativas · R$ {totalAberto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} em aberto
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="hidden md:flex items-center gap-1.5 h-9 px-3.5 border border-line bg-surface text-gunmetal text-[13px] font-medium rounded-md hover:border-gunmetal transition-colors">
            Exportar
          </button>
          <Link
            href="/os/novo"
            className="flex items-center gap-1.5 h-9 px-3.5 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <line x1="8" y1="3" x2="8" y2="13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
              <line x1="3" y1="8" x2="13" y2="8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
            </svg>
            Nova OS
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-line mb-0 overflow-x-auto">
        {TABS.map(({ label, status }) => (
          <button
            key={status}
            onClick={() => setTab(status)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === status ? 'text-gunmetal border-gunmetal' : 'text-mute border-transparent hover:text-gunmetal'
            }`}
          >
            {label}
            <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${
              tab === status ? 'bg-gunmetal text-white' : 'bg-surface-2 text-mute'
            }`}>
              {counts[status]}
            </span>
          </button>
        ))}
      </div>

      {loading && <div className="pt-8"><Spinner /></div>}
      {error && <p className="pt-4 text-sm text-red-500">Erro: {error}</p>}
      {!loading && !error && filtered.length === 0 && (
        <div className="text-center py-16 text-mute text-[13px]">Nenhuma OS.</div>
      )}

      {/* Desktop table */}
      {filtered.length > 0 && (
        <div className="hidden md:block bg-surface border border-line rounded-lg overflow-hidden mt-4">
          {/* Head */}
          <div className="grid text-[11px] uppercase tracking-widest font-semibold text-mute bg-surface-2 px-4 py-2.5"
            style={{ gridTemplateColumns: '110px 1.2fr 1fr 160px 100px 100px' }}>
            <span>OS</span>
            <span>Cliente · veículo</span>
            <span>Descrição</span>
            <span>Status</span>
            <span>Data</span>
            <span className="text-right">Valor</span>
          </div>
          {filtered.map((o) => (
            <Link
              key={o.id}
              href={`/os/${o.id}`}
              className="grid items-center px-4 py-3.5 border-t border-line-soft hover:bg-bg transition-colors"
              style={{ gridTemplateColumns: '110px 1.2fr 1fr 160px 100px 100px' }}
            >
              <span className="font-mono text-[13px] text-gunmetal font-medium">{o.numero}</span>
              <span>
                <div className="text-[13px] text-gunmetal font-medium truncate">
                  {(o as OrdemServico & { cliente_nome?: string }).cliente_nome ?? '—'}
                </div>
                <div className="text-[12px] text-mute font-mono truncate">
                  {(o as OrdemServico & { veiculo_placa?: string }).veiculo_placa ?? ''}
                </div>
              </span>
              <span className="text-[13px] text-body truncate pr-4">{o.descricao_estruturada ?? '—'}</span>
              <span><StatusBadge status={o.status} /></span>
              <span className="font-mono text-[12px] text-mute">{new Date(o.criado_em).toLocaleDateString('pt-BR')}</span>
              <span className="font-mono text-[13px] text-gunmetal font-semibold text-right">
                R$ {Number(o.total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </Link>
          ))}
        </div>
      )}

      {/* Mobile cards */}
      <div className="md:hidden mt-4 space-y-2.5">
        {filtered.map((os) => (
          <OSCard key={os.id} os={os} />
        ))}
      </div>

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
