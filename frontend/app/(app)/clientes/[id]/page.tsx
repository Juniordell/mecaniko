'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { getCliente, updateCliente } from '@/lib/api'
import { Spinner } from '@/components/primitives/Spinner'
import type { ClienteDetalhe } from '@/lib/types'

export default function ClienteDetailPage() {
  const params = useParams()
  const id = params.id as string

  const [cliente, setCliente] = useState<ClienteDetalhe | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getCliente(id)
      .then(setCliente)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [id])

  const handleBlur = async (field: 'nome' | 'telefone' | 'email', value: string) => {
    if (!cliente) return
    try {
      const updated = await updateCliente(id, { [field]: value })
      setCliente(updated)
    } catch {
      // ignore update errors silently
    }
  }

  if (loading) return <div className="p-8"><Spinner /></div>
  if (error) return <div className="p-8 text-red-400">Erro: {error}</div>
  if (!cliente) return null

  return (
    <main className="min-h-screen bg-gunmetal text-offwhite p-4 max-w-lg mx-auto space-y-6">
      <h1 className="text-xl font-semibold">{cliente.nome}</h1>

      <section className="space-y-3">
        <div>
          <label className="block text-xs text-offwhite/50 mb-1">Nome</label>
          <input
            defaultValue={cliente.nome}
            onBlur={(e) => handleBlur('nome', e.target.value)}
            className="w-full bg-white/10 rounded px-3 py-2 text-offwhite text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-offwhite/50 mb-1">Telefone</label>
          <input
            defaultValue={cliente.telefone}
            onBlur={(e) => handleBlur('telefone', e.target.value)}
            className="w-full bg-white/10 rounded px-3 py-2 text-offwhite text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-offwhite/50 mb-1">Email</label>
          <input
            defaultValue={cliente.email ?? ''}
            onBlur={(e) => handleBlur('email', e.target.value)}
            className="w-full bg-white/10 rounded px-3 py-2 text-offwhite text-sm"
          />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold mb-3 text-offwhite/70">Veículos</h2>
        <div className="space-y-2">
          {cliente.veiculos.map((v) => (
            <div key={v.id} className="bg-white/5 rounded-lg p-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="font-mono text-yellow">{v.placa}</span>
                <span className="text-offwhite/50">{v.total_os} OS</span>
              </div>
              <p>{v.marca} {v.modelo} · {v.ano}</p>
              <p className="text-xs text-offwhite/40">
                Última visita: {v.ultima_visita ?? 'Nunca'}
              </p>
            </div>
          ))}
          {cliente.veiculos.length === 0 && (
            <p className="text-sm text-offwhite/40">Nenhum veículo.</p>
          )}
        </div>
      </section>
    </main>
  )
}
