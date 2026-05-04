'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getClientes, getClientesRetorno } from '@/lib/api'
import { ClienteCard } from '@/components/clientes/ClienteCard'
import { Spinner } from '@/components/primitives/Spinner'
import type { ClienteListItem } from '@/lib/types'

type Tab = 'todos' | 'retorno'

export default function ClientesPage() {
  const [tab, setTab] = useState<Tab>('todos')
  const [clientes, setClientes] = useState<ClienteListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    const fn = tab === 'todos' ? getClientes : getClientesRetorno
    fn()
      .then(setClientes)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [tab])

  return (
    <div className="p-4 md:p-7">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Clientes</h1>
          <p className="text-[13px] text-mute mt-1">{clientes.length} clientes</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-line mb-5">
        {([['todos', 'Todos'], ['retorno', 'Para retorno']] as [Tab, string][]).map(([t, l]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-[13px] font-medium border-b-2 -mb-px transition-colors ${
              tab === t
                ? 'text-gunmetal border-gunmetal'
                : 'text-mute border-transparent hover:text-gunmetal'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {loading && <Spinner />}
      {error && <p className="text-sm text-red-500">Erro: {error}</p>}
      {!loading && !error && clientes.length === 0 && (
        <div className="text-center py-12 text-mute text-sm">Nenhum cliente.</div>
      )}

      <div className="space-y-2">
        {clientes.map((c) => (
          <Link key={c.id} href={`/clientes/${c.id}`}>
            <ClienteCard cliente={c} />
          </Link>
        ))}
      </div>
    </div>
  )
}
