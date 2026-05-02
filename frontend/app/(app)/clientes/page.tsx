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
    <main className="min-h-screen bg-gunmetal text-offwhite p-4 max-w-lg mx-auto">
      <h1 className="text-lg font-semibold mb-4">Clientes</h1>

      <div className="flex gap-2 mb-4">
        {(['todos', 'retorno'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`text-xs px-4 py-1.5 rounded-full capitalize ${
              tab === t ? 'bg-yellow text-gunmetal font-semibold' : 'bg-white/10 text-offwhite'
            }`}
          >
            {t === 'todos' ? 'Todos' : 'Retorno'}
          </button>
        ))}
      </div>

      {loading && <Spinner />}
      {error && <p className="text-sm text-red-400">Erro: {error}</p>}
      {!loading && !error && clientes.length === 0 && (
        <p className="text-sm text-offwhite/50 text-center mt-12">Nenhum cliente.</p>
      )}
      <div className="space-y-3">
        {clientes.map((c) => (
          <Link key={c.id} href={`/clientes/${c.id}`}>
            <ClienteCard cliente={c} />
          </Link>
        ))}
      </div>
    </main>
  )
}
