'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getAllPedidos, patchPedido, imprimirPedido } from '@/lib/api'
import { Spinner } from '@/components/primitives/Spinner'
import type { PedidoPeca } from '@/lib/types'

const fmtBRL = (v: number | string) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v))

const timeSince = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

const STATUS_BADGE: Record<PedidoPeca['status'], { label: string; cls: string; dot: string }> = {
  aguardando_envio_manual: {
    label: 'Aguardando envio',
    cls: 'bg-amber-soft text-[#8A6F1A] border-amber-200',
    dot: '#B7852A',
  },
  enviado_whatsapp: {
    label: 'Enviado',
    cls: 'bg-blue-soft text-blue border-blue/20',
    dot: '#2A6FB7',
  },
  concluido: {
    label: 'Concluído',
    cls: 'bg-green-soft text-green border-green/20',
    dot: '#1E9E5E',
  },
  cancelado: {
    label: 'Cancelado',
    cls: 'bg-red-50 text-red border-red-200',
    dot: '#C73E47',
  },
}

type Tab = 'abertos' | 'historico'

export default function PedidosPage() {
  const [tab, setTab] = useState<Tab>('abertos')
  const [pedidos, setPedidos] = useState<PedidoPeca[]>([])
  const [loading, setLoading] = useState(true)
  const [initialized, setInitialized] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const fetchData = (which: Tab) => {
    setLoading(true)
    setError(null)
    getAllPedidos(which === 'abertos')
      .then(setPedidos)
      .catch((e) => setError(String(e)))
      .finally(() => {
        setLoading(false)
        setInitialized(true)
      })
  }

  useEffect(() => {
    fetchData(tab)
  }, [tab])

  const handlePatch = async (id: string, status: PedidoPeca['status']) => {
    setBusyId(id)
    try {
      const updated = await patchPedido(id, status)
      // If we're on "abertos" and the new status removes it from that view, drop it
      if (tab === 'abertos' && (updated.status === 'concluido' || updated.status === 'cancelado')) {
        setPedidos((prev) => prev.filter((p) => p.id !== id))
      } else {
        setPedidos((prev) => prev.map((p) => (p.id === id ? updated : p)))
      }
    } catch (e) {
      setError(String(e))
    } finally {
      setBusyId(null)
    }
  }

  const handleImprimir = async (id: string) => {
    try {
      await imprimirPedido(id)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const totalAberto = pedidos
    .filter((p) => p.status !== 'cancelado')
    .reduce((s, p) => s + Number(p.valor) * p.quantidade, 0)

  return (
    <div className="p-4 md:p-7 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Pedidos de peças</h1>
          <p className="text-[13px] text-mute mt-1">
            {pedidos.length} pedido{pedidos.length === 1 ? '' : 's'}
            {tab === 'abertos' && totalAberto > 0 && ` · ${fmtBRL(totalAberto)} em aberto`}
            {loading && initialized && (
              <span className="ml-2 inline-block w-3 h-3 border-2 border-mute/30 border-t-mute rounded-full animate-spin align-middle" />
            )}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-line mb-4">
        {(
          [
            ['abertos', 'Abertos'],
            ['historico', 'Histórico'],
          ] as [Tab, string][]
        ).map(([t, l]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-2.5 text-[13px] font-medium border-b-2 -mb-px transition-colors ${
              tab === t
                ? 'text-gunmetal border-gunmetal'
                : 'text-mute border-transparent hover:text-gunmetal'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {error && <p className="text-[13px] text-red-500 mb-4">{error}</p>}

      {!initialized && loading && <div className="pt-8"><Spinner /></div>}

      {initialized && pedidos.length === 0 && (
        <div className="text-center py-16 text-[13px] text-mute">
          {tab === 'abertos' ? 'Nenhum pedido aberto.' : 'Nenhum pedido no histórico.'}
        </div>
      )}

      <div
        className={`space-y-2.5 transition-opacity duration-150 ${
          loading && initialized ? 'opacity-50' : 'opacity-100'
        }`}
      >
        {pedidos.map((p) => {
          const badge = STATUS_BADGE[p.status]
          const total = Number(p.valor) * p.quantidade
          const busy = busyId === p.id
          return (
            <div
              key={p.id}
              className="bg-surface border border-line rounded-xl p-4 hover:border-gunmetal/30 transition-colors"
            >
              <div className="flex items-start gap-3">
                <span
                  className="w-2 h-2 rounded-full shrink-0 mt-2"
                  style={{ background: badge.dot }}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-gunmetal leading-tight truncate">
                        {p.peca_descricao}
                      </p>
                      <p className="text-[12px] text-mute mt-0.5">
                        {p.fornecedor_nome}
                        {p.fornecedor_whatsapp && (
                          <span className="font-mono"> · {p.fornecedor_whatsapp}</span>
                        )}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mt-2 text-[12px] text-mute flex-wrap">
                    {p.os_numero && (
                      <Link
                        href={`/os/${p.os_id}`}
                        className="font-mono hover:text-gunmetal underline-offset-2 hover:underline"
                      >
                        {p.os_numero}
                      </Link>
                    )}
                    {p.part_number && (
                      <span className="font-mono text-faint">{p.part_number}</span>
                    )}
                    <span>{p.quantidade}× {fmtBRL(p.valor)}</span>
                    <span className="ml-auto font-mono font-semibold text-gunmetal">
                      {fmtBRL(total)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-line-soft flex-wrap">
                    <span className="text-[11px] text-faint mr-auto">há {timeSince(p.criado_em)}</span>

                    {p.status === 'aguardando_envio_manual' && p.wa_link && (
                      <a
                        href={p.wa_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-7 px-2.5 text-[11px] font-medium rounded-md border border-line bg-surface text-gunmetal hover:border-gunmetal transition-colors"
                      >
                        Abrir WhatsApp
                      </a>
                    )}

                    {p.status === 'aguardando_envio_manual' && (
                      <button
                        onClick={() => handlePatch(p.id, 'enviado_whatsapp')}
                        disabled={busy}
                        className="h-7 px-2.5 text-[11px] font-medium rounded-md border border-line bg-surface text-gunmetal hover:border-gunmetal transition-colors disabled:opacity-50"
                      >
                        Marcar enviado
                      </button>
                    )}

                    {(p.status === 'aguardando_envio_manual' || p.status === 'enviado_whatsapp') && (
                      <button
                        onClick={() => handlePatch(p.id, 'concluido')}
                        disabled={busy}
                        className="h-7 px-2.5 text-[11px] font-medium rounded-md bg-gunmetal text-white hover:bg-black transition-colors disabled:opacity-50"
                      >
                        Marcar recebido
                      </button>
                    )}

                    {(p.status === 'aguardando_envio_manual' || p.status === 'enviado_whatsapp') && (
                      <button
                        onClick={() => handlePatch(p.id, 'cancelado')}
                        disabled={busy}
                        className="h-7 px-2.5 text-[11px] text-mute rounded-md hover:bg-red-50 hover:text-red border border-transparent hover:border-red-200 transition-colors disabled:opacity-50"
                      >
                        Cancelar
                      </button>
                    )}

                    <button
                      onClick={() => handleImprimir(p.id)}
                      className="h-7 px-2.5 text-[11px] font-medium rounded-md border border-line bg-surface text-gunmetal hover:border-gunmetal transition-colors"
                    >
                      Imprimir
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
