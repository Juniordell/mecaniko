'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getCliente, updateCliente } from '@/lib/api'
import { Spinner } from '@/components/primitives/Spinner'
import type { ClienteDetalhe } from '@/lib/types'

const inputCls = 'h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all w-full'

export default function ClienteDetailPage() {
  const params = useParams()
  const router = useRouter()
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
    } catch { /* silent */ }
  }

  if (loading) return <div className="p-8"><Spinner /></div>
  if (error) return <div className="p-8 text-sm text-red-500">Erro: {error}</div>
  if (!cliente) return null

  const initials = cliente.nome.split(' ').map((p) => p[0]).slice(0, 2).join('')

  return (
    <div className="p-4 md:p-7 max-w-2xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-gunmetal text-white flex items-center justify-center text-[15px] font-semibold flex-shrink-0">
          {initials}
        </div>
        <div>
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">{cliente.nome}</h1>
          <p className="text-[13px] text-mute font-mono">{cliente.telefone}</p>
        </div>
      </div>

      {/* Dados */}
      <div className="bg-surface border border-line rounded-lg p-6">
        <div className="text-[14px] font-semibold text-gunmetal mb-4">Dados do cliente</div>
        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">Nome</label>
            <input className={inputCls} defaultValue={cliente.nome} onBlur={(e) => handleBlur('nome', e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">Telefone</label>
            <input className={inputCls} defaultValue={cliente.telefone} onBlur={(e) => handleBlur('telefone', e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">Email</label>
            <input className={inputCls} defaultValue={cliente.email ?? ''} onBlur={(e) => handleBlur('email', e.target.value)} placeholder="—" />
          </div>
        </div>
      </div>

      {/* Veículos */}
      <div className="bg-surface border border-line rounded-lg p-6">
        <div className="text-[14px] font-semibold text-gunmetal mb-4">Veículos</div>
        <div className="space-y-2.5">
          {cliente.veiculos.map((v) => (
            <div key={v.id} className="bg-surface-2 border border-line-soft rounded-md p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[13px] font-semibold text-gunmetal tracking-wider">{v.placa}</span>
                <span className="text-[12px] text-mute">{v.total_os} OS</span>
              </div>
              <p className="text-[13px] text-body">{v.marca} {v.modelo} · {v.ano}</p>
              <p className="text-[12px] text-mute mt-1">Última visita: {v.ultima_visita ?? 'Nunca'}</p>
            </div>
          ))}
          {cliente.veiculos.length === 0 && (
            <p className="text-[13px] text-mute text-center py-4">Nenhum veículo.</p>
          )}
        </div>
      </div>
    </div>
  )
}
