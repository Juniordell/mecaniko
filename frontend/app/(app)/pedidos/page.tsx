'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getAllPedidos, patchPedido, imprimirPedido } from '@/lib/api'
import { SkeletonList } from '@/components/primitives/Skeleton'
import { LoadingDots } from '@/components/primitives/Spinner'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { useToast } from '@/components/primitives/Toast'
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
    cls: 'bg-accent-soft text-accent-deep border-accent/30',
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
    cls: 'bg-red-soft text-red border-red-deep/20',
    dot: '#C73E47',
  },
}

type Tab = 'abertos' | 'historico'

export default function PedidosPage() {
  const toast = useToast()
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
      const label =
        status === 'enviado_whatsapp' ? 'Marcado como enviado'
        : status === 'concluido' ? 'Pedido concluído'
        : status === 'cancelado' ? 'Pedido cancelado'
        : 'Pedido atualizado'
      toast.success(label)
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
    <div className="content">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Pedidos de peças</h1>
          <p className="page-sub">
            {pedidos.length} {pedidos.length === 1 ? 'pedido' : 'pedidos'}
            {tab === 'abertos' && totalAberto > 0 && ` · ${fmtBRL(totalAberto)} em aberto`}
            {loading && initialized && (
              <span className="ml-2 inline-flex items-center text-ink-7">
                <LoadingDots />
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {(
          [
            ['abertos', 'Abertos'],
            ['historico', 'Histórico'],
          ] as [Tab, string][]
        ).map(([t, l]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={'tab ' + (tab === t ? 'tab--active' : '')}
          >
            {l}
          </button>
        ))}
      </div>

      {error && <p className="text-body text-red mb-4" role="alert" aria-live="polite">{error}</p>}

      {!initialized && loading && <SkeletonList rows={5} cols={3} />}

      {initialized && pedidos.length === 0 && (
        <EmptyState
          icon={EmptyIcon.inbox}
          title={tab === 'abertos' ? 'Nenhum pedido em aberto' : 'Histórico vazio'}
          description={
            tab === 'abertos'
              ? 'Pedidos de peças aparecem aqui quando você usar “Pedir” em uma OS.'
              : 'Pedidos concluídos ou cancelados ficam guardados aqui.'
          }
        />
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
              className="bg-surface border border-line rounded-xl p-4 hover:border-ink-12/30 transition-colors"
            >
              <div className="flex items-start gap-3">
                <span
                  className="w-2 h-2 rounded-full shrink-0 mt-2"
                  style={{ background: badge.dot }}
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <div className="min-w-0">
                      <p className="text-section font-semibold text-ink-12 leading-tight truncate">
                        {p.peca_descricao}
                      </p>
                      <p className="text-caption text-ink-7 mt-0.5">
                        {p.fornecedor_nome}
                        {p.fornecedor_whatsapp && (
                          <span className="font-mono"> · {p.fornecedor_whatsapp}</span>
                        )}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-micro font-semibold px-2 py-0.5 rounded-full border ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mt-2 text-caption text-ink-7 flex-wrap">
                    {p.os_numero && (
                      <Link
                        href={`/os/${p.os_id}`}
                        className="font-mono hover:text-ink-12 underline-offset-2 hover:underline"
                      >
                        {p.os_numero}
                      </Link>
                    )}
                    {p.part_number && (
                      <span className="font-mono text-ink-7">{p.part_number}</span>
                    )}
                    <span>{p.quantidade}× {fmtBRL(p.valor)}</span>
                    <span className="ml-auto font-mono font-semibold text-ink-12">
                      {fmtBRL(total)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-line-soft flex-wrap">
                    <span className="text-micro text-ink-7 mr-auto">há {timeSince(p.criado_em)}</span>

                    {p.status === 'aguardando_envio_manual' && p.wa_link && (
                      <a
                        href={p.wa_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-control-touch md:min-h-control-sm md:h-control-sm px-2.5 text-micro font-medium rounded-md border border-line bg-surface text-ink-12 hover:border-ink-12 transition-colors inline-flex items-center"
                      >
                        Abrir WhatsApp
                      </a>
                    )}

                    {p.status === 'aguardando_envio_manual' && (
                      <button
                        onClick={() => handlePatch(p.id, 'enviado_whatsapp')}
                        disabled={busy}
                        className="min-h-control-touch md:min-h-control-sm md:h-control-sm px-2.5 text-micro font-medium rounded-md border border-line bg-surface text-ink-12 hover:border-ink-12 transition-colors disabled:opacity-50 inline-flex items-center"
                      >
                        Marcar enviado
                      </button>
                    )}

                    {(p.status === 'aguardando_envio_manual' || p.status === 'enviado_whatsapp') && (
                      <button
                        onClick={() => handlePatch(p.id, 'concluido')}
                        disabled={busy}
                        className="min-h-control-touch md:min-h-control-sm md:h-control-sm px-2.5 text-micro font-medium rounded-md bg-ink-12 text-white hover:bg-ink-12 transition-colors disabled:opacity-50 inline-flex items-center"
                      >
                        Marcar recebido
                      </button>
                    )}

                    {(p.status === 'aguardando_envio_manual' || p.status === 'enviado_whatsapp') && (
                      <button
                        onClick={() => handlePatch(p.id, 'cancelado')}
                        disabled={busy}
                        className="min-h-control-touch md:min-h-control-sm md:h-control-sm px-2.5 text-micro text-ink-7 rounded-md hover:bg-red-soft hover:text-red border border-transparent hover:border-red-deep/20 transition-colors disabled:opacity-50 inline-flex items-center"
                      >
                        Cancelar
                      </button>
                    )}

                    <button
                      onClick={() => handleImprimir(p.id)}
                      className="min-h-control-touch md:min-h-control-sm md:h-control-sm px-2.5 text-micro font-medium rounded-md border border-line bg-surface text-ink-12 hover:border-ink-12 transition-colors inline-flex items-center"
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
