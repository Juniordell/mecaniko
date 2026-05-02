'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { OrdemServico, OSStatus } from '@/lib/types'
import { getOSList } from '@/lib/api'
import { OSCard } from '@/components/os/OSCard'
import { Button } from '@/components/primitives/Button'
import { Spinner } from '@/components/primitives/Spinner'

const TABS: { label: string; status: OSStatus | 'all' }[] = [
  { label: 'Todos', status: 'all' },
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

  return (
    <main className="min-h-screen bg-gunmetal text-offwhite p-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold">Ordens de Serviço</h1>
      </div>

      <div className="flex gap-2 overflow-x-auto mb-4">
        {TABS.map(({ label, status }) => (
          <button
            key={status}
            onClick={() => setTab(status)}
            className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap ${
              tab === status ? 'bg-yellow text-gunmetal font-semibold' : 'bg-white/10 text-offwhite'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && <Spinner />}
      {error && <p className="text-sm text-red-400">Erro: {error}</p>}
      {!loading && !error && filtered.length === 0 && (
        <p className="text-sm text-offwhite/50 text-center mt-12">Nenhuma OS.</p>
      )}
      <div className="space-y-3">
        {filtered.map((os) => (
          <OSCard key={os.id} os={os} />
        ))}
      </div>

      <Link href="/os/novo" className="fixed bottom-24 right-4">
        <Button className="rounded-full w-14 h-14 text-2xl shadow-lg">+</Button>
      </Link>
    </main>
  )
}
