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

  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    setLoading(true)
    setError(null)
    const fn = tab === 'todos' ? getClientes : getClientesRetorno
    fn()
      .then(setClientes)
      .catch((e) => setError(String(e)))
      .finally(() => { setLoading(false); setInitialized(true) })
  }, [tab])

  return (
    <div className="p-4 md:p-7">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Clientes</h1>
          <p className="text-[13px] text-mute mt-1">
            {clientes.length} clientes
            {loading && initialized && (
              <span className="ml-2 inline-block w-3 h-3 border-2 border-mute/30 border-t-mute rounded-full animate-spin align-middle" />
            )}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-line mb-0">
        {([['todos', 'Todos'], ['retorno', 'Para retorno']] as [Tab, string][]).map(([t, l]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-[13px] font-medium border-b-2 -mb-px transition-colors ${
              tab === t ? 'text-gunmetal border-gunmetal' : 'text-mute border-transparent hover:text-gunmetal'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {!initialized && loading && <div className="pt-8"><Spinner /></div>}
      {error && <p className="pt-4 text-sm text-red-500">Erro: {error}</p>}
      {initialized && !loading && !error && clientes.length === 0 && (
        <div className="text-center py-16 text-mute text-[13px]">Nenhum cliente.</div>
      )}

      {/* Desktop table */}
      {clientes.length > 0 && (
        <div className={`hidden md:block bg-surface border border-line rounded-lg overflow-hidden mt-4 transition-opacity duration-150 ${loading ? 'opacity-50' : 'opacity-100'}`}>
          <div className="grid text-[11px] uppercase tracking-widest font-semibold text-mute bg-surface-2 px-4 py-2.5"
            style={{ gridTemplateColumns: '40px 1.2fr 1fr 1fr 120px 80px' }}>
            <span></span>
            <span>Nome</span>
            <span>WhatsApp</span>
            <span>Última OS</span>
            <span className="text-right">Total LTV</span>
            <span className="text-right">OS</span>
          </div>
          {clientes.map((c) => {
            const initials = c.nome.split(' ').map((p) => p[0]).slice(0, 2).join('')
            return (
              <Link
                key={c.id}
                href={`/clientes/${c.id}`}
                className="grid items-center px-4 py-3 border-t border-line-soft hover:bg-bg transition-colors"
                style={{ gridTemplateColumns: '40px 1.2fr 1fr 1fr 120px 80px' }}
              >
                <div className="w-7 h-7 rounded-full bg-gunmetal text-white flex items-center justify-center text-[11px] font-semibold">
                  {initials}
                </div>
                <span className="text-[13px] font-medium text-gunmetal">{c.nome}</span>
                <span className="font-mono text-[12px] text-body">{c.telefone}</span>
                <span className="text-[12px] text-mute">{c.ultima_visita ?? '—'}</span>
                <span className="font-mono text-[13px] font-medium text-gunmetal text-right">{c.total_gasto}</span>
                <span className="font-mono text-[13px] text-mute text-right">{c.total_os}</span>
              </Link>
            )
          })}
        </div>
      )}

      {/* Mobile cards */}
      <div className={`md:hidden mt-4 space-y-2 transition-opacity duration-150 ${loading ? 'opacity-50' : 'opacity-100'}`}>
        {clientes.map((c) => (
          <Link key={c.id} href={`/clientes/${c.id}`}>
            <ClienteCard cliente={c} />
          </Link>
        ))}
      </div>
    </div>
  )
}
