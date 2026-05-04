'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { OrdemServico, OSStatus } from '@/lib/types'
import { getOSList } from '@/lib/api'
import { OSCard } from '@/components/os/OSCard'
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
  const counts = Object.fromEntries(
    TABS.map(({ status }) => [status, status === 'all' ? orders.length : orders.filter((o) => o.status === status).length])
  )

  return (
    <div className="p-4 md:p-7">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Ordens de Serviço</h1>
          <p className="text-[13px] text-mute mt-1">{orders.length} OS · R$ {orders.reduce((s, o) => s + Number(o.total), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} em aberto</p>
        </div>
        <Link
          href="/os/novo"
          className="hidden md:flex items-center gap-1.5 h-9 px-3.5 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors"
        >
          + Nova OS
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-line mb-5 overflow-x-auto">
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
            <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${
              tab === status ? 'bg-gunmetal text-white' : 'bg-surface-2 text-mute'
            }`}>
              {counts[status]}
            </span>
          </button>
        ))}
      </div>

      {loading && <Spinner />}
      {error && <p className="text-sm text-red-500">Erro: {error}</p>}
      {!loading && !error && filtered.length === 0 && (
        <div className="text-center py-12 text-mute text-sm">Nenhuma OS.</div>
      )}

      <div className="space-y-2.5">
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
