'use client'

import { useState } from 'react'
import Link from 'next/link'
import { patchPedido, imprimirPedido } from '@/lib/api'
import { usePedidos, mutatePedidos } from '@/lib/cache'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { CollectionShell } from '@/components/primitives/Collection'
import { DataTable, type Column } from '@/components/primitives/DataTable'
import { Tabs, TabPanel } from '@/components/primitives/Tabs'
import { Button } from '@/components/primitives/Button'
import { StatusDot, type DotTone } from '@/components/primitives/StatusDot'
import { useToast } from '@/components/primitives/Toast'
import type { PedidoPeca } from '@/lib/types'
import { fmtBR, fmtDateBR } from '@/components/primitives/Design'

const PEDIDO_STATUS: Record<PedidoPeca['status'], { tone: DotTone; label: string }> = {
  aguardando_envio_manual: { tone: 'warn', label: 'Aguardando envio' },
  enviado_whatsapp: { tone: 'info', label: 'Enviado' },
  concluido: { tone: 'success', label: 'Concluído' },
  cancelado: { tone: 'danger', label: 'Cancelado' },
}

type Tab = 'abertos' | 'historico'

export default function PedidosPage() {
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('abertos')
  const [busyId, setBusyId] = useState<string | null>(null)

  // Both buckets so the tab counts are real (not the active-tab-only
  // number the audit flagged on /clientes). SWR dedupes + caches.
  const abertos = usePedidos(true)
  const historico = usePedidos(false)

  const handlePatch = async (id: string, status: PedidoPeca['status']) => {
    setBusyId(id)
    try {
      await patchPedido(id, status)
      await Promise.all([mutatePedidos(true), mutatePedidos(false)])
      toast.success(
        status === 'enviado_whatsapp' ? 'Marcado como enviado'
        : status === 'concluido' ? 'Pedido concluído'
        : status === 'cancelado' ? 'Pedido cancelado'
        : 'Pedido atualizado',
      )
    } catch {
      toast.error('Não foi possível atualizar o pedido. Tente de novo.')
    } finally {
      setBusyId(null)
    }
  }

  const handleImprimir = async (id: string) => {
    try {
      await imprimirPedido(id)
    } catch {
      toast.error('Não foi possível abrir a impressão.')
    }
  }

  const totalAberto = (abertos.data ?? [])
    .filter((p) => p.status !== 'cancelado')
    .reduce((s, p) => s + Number(p.valor) * p.quantidade, 0)

  const Actions = ({ p }: { p: PedidoPeca }) => {
    const busy = busyId === p.id
    return (
      <div className="flex items-center gap-2 flex-wrap justify-end">
        {p.status === 'aguardando_envio_manual' && p.wa_link && (
          <Button variant="ghost" size="sm" onClick={() => window.open(p.wa_link!, '_blank', 'noopener')}>
            Abrir WhatsApp
          </Button>
        )}
        {p.status === 'aguardando_envio_manual' && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => handlePatch(p.id, 'enviado_whatsapp')}>
            Marcar enviado
          </Button>
        )}
        {(p.status === 'aguardando_envio_manual' || p.status === 'enviado_whatsapp') && (
          <Button size="sm" disabled={busy} onClick={() => handlePatch(p.id, 'concluido')}>
            Marcar recebido
          </Button>
        )}
        {(p.status === 'aguardando_envio_manual' || p.status === 'enviado_whatsapp') && (
          <Button variant="danger-quiet" size="sm" disabled={busy} onClick={() => handlePatch(p.id, 'cancelado')}>
            Cancelar
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => handleImprimir(p.id)}>
          Imprimir
        </Button>
      </div>
    )
  }

  const columns: Column<PedidoPeca>[] = [
    {
      key: 'peca',
      header: 'Peça',
      width: 'minmax(0,2fr)',
      render: (p) => (
        <div className="min-w-0">
          <p className="text-body font-medium text-ink-12 truncate">{p.peca_descricao}</p>
          <p className="text-micro text-ink-7 truncate">
            {p.fornecedor_nome}
            {p.part_number && <span className="font-mono"> · {p.part_number}</span>}
          </p>
        </div>
      ),
    },
    {
      key: 'os',
      header: 'OS',
      width: '90px',
      render: (p) =>
        p.os_numero ? (
          <Link href={`/os/${p.os_id}`} className="font-mono text-caption text-ink-9 hover:text-ink-12 hover:underline underline-offset-2">
            {p.os_numero}
          </Link>
        ) : <span className="text-ink-6">—</span>,
    },
    { key: 'qtd', header: 'Qtd', width: '70px', align: 'right', render: (p) => <span className="num text-caption">{p.quantidade}×</span> },
    { key: 'total', header: 'Total', width: '110px', align: 'right', render: (p) => <span className="num font-semibold text-ink-12">{fmtBR(Number(p.valor) * p.quantidade)}</span> },
    { key: 'status', header: 'Status', width: '150px', render: (p) => <StatusDot tone={PEDIDO_STATUS[p.status].tone}>{PEDIDO_STATUS[p.status].label}</StatusDot> },
    { key: 'acoes', header: '', width: 'minmax(0,1.4fr)', align: 'right', render: (p) => <Actions p={p} /> },
  ]

  const renderCard = (p: PedidoPeca) => (
    <div className="card p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-section font-semibold text-ink-12 leading-tight truncate">{p.peca_descricao}</p>
          <p className="text-caption text-ink-7 mt-0.5 truncate">{p.fornecedor_nome}</p>
        </div>
        <StatusDot tone={PEDIDO_STATUS[p.status].tone} className="shrink-0 mt-0.5">
          {PEDIDO_STATUS[p.status].label}
        </StatusDot>
      </div>
      <div className="flex items-center gap-3 text-caption text-ink-7 flex-wrap">
        {p.os_numero && (
          <Link href={`/os/${p.os_id}`} className="font-mono hover:text-ink-12 hover:underline underline-offset-2">{p.os_numero}</Link>
        )}
        <span>{p.quantidade}× {fmtBR(p.valor)}</span>
        <span className="ml-auto num font-semibold text-ink-12">{fmtBR(Number(p.valor) * p.quantidade)}</span>
      </div>
      <div className="flex items-center gap-2 pt-2 border-t border-line-soft">
        <span className="text-micro text-ink-7 mr-auto">{fmtDateBR(p.criado_em, 'relative')}</span>
        <Actions p={p} />
      </div>
    </div>
  )

  const renderBucket = (which: Tab) => {
    const bucket = which === 'abertos' ? abertos : historico
    return (
      <DataTable
        columns={columns}
        rows={bucket.data ?? []}
        getRowKey={(p) => p.id}
        renderCard={renderCard}
        loading={bucket.isLoading}
        error={bucket.error ? 'Não foi possível carregar os pedidos.' : undefined}
        onRetry={() => bucket.mutate()}
        empty={
          <EmptyState
            icon={EmptyIcon.inbox}
            title={which === 'abertos' ? 'Nenhum pedido em aberto' : 'Histórico vazio'}
            description={
              which === 'abertos'
                ? 'Pedidos de peças aparecem aqui quando você usar "Pedir" em uma OS.'
                : 'Pedidos concluídos ou cancelados ficam guardados aqui.'
            }
          />
        }
      />
    )
  }

  return (
    <CollectionShell
      title="Pedidos de peças"
      subtitle={
        totalAberto > 0
          ? `${(abertos.data ?? []).length} em aberto · ${fmtBR(totalAberto)}`
          : undefined
      }
      maxWidth="max-w-6xl"
    >
      <Tabs
        aria-label="Filtrar pedidos"
        value={tab}
        onChange={setTab}
        className="mb-4"
        items={[
          { value: 'abertos', label: 'Abertos', count: abertos.data?.length },
          { value: 'historico', label: 'Histórico', count: historico.data?.length },
        ]}
      >
        <TabPanel value="abertos">{renderBucket('abertos')}</TabPanel>
        <TabPanel value="historico">{renderBucket('historico')}</TabPanel>
      </Tabs>
    </CollectionShell>
  )
}
