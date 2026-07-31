'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { marcarNotificacaoLida, marcarTodasNotificacoesLidas } from '@/lib/api'
import { useNotificacoes, mutateNotificacoes } from '@/lib/cache'
import type { NotificacaoItem } from '@/lib/types'
import { fmtDateBR } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { Popover } from '@/components/primitives/Popover'
import { SkeletonPanelRows } from '@/components/primitives/Skeleton'
import { useToast } from '@/components/primitives/Toast'

/**
 * Real notifications: backend feed (OS aprovada, WhatsApp recebido,
 * lembrete enviado) with read state, count badge, mark-read on open and
 * mark-all. Replaces the old bell that just re-rendered dashboard
 * "próximos retornos" with a bare dot.
 */
export function NotificationBell() {
  const router = useRouter()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useNotificacoes()

  const itens = data?.itens ?? []
  const unread = data?.nao_lidas ?? 0

  function openItem(n: NotificacaoItem) {
    setOpen(false)
    if (!n.lida) {
      marcarNotificacaoLida(n.id)
        .then(() => mutateNotificacoes())
        .catch(() => toast.error('Não foi possível marcar como lida'))
    }
    if (n.href) router.push(n.href)
  }

  function markAll() {
    marcarTodasNotificacoesLidas()
      .then(() => mutateNotificacoes())
      .catch(() => toast.error('Não foi possível marcar todas como lidas'))
  }

  return (
    <Popover
      align="end"
      open={open}
      onOpenChange={setOpen}
      className="w-80 max-w-[calc(100vw-24px)] p-0 overflow-hidden"
      trigger={
        <button
          type="button"
          aria-label={
            unread > 0 ? `Notificações — ${unread} não lidas` : 'Notificações'
          }
          className="relative w-9 h-control-lg flex items-center justify-center rounded-mk-md hover:bg-surface-2 border border-transparent hover:border-line transition-colors text-ink-7 hover:text-ink-12"
        >
          <Icon name="bell" size={16} />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-mk-pill bg-red text-white text-meta font-bold flex items-center justify-center border border-surface">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      }
    >
      <div className="px-4 py-3 border-b border-line-soft flex items-center justify-between gap-2">
        <p className="text-body font-semibold text-ink-12">Notificações</p>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAll}
            className="text-micro font-medium text-ink-7 hover:text-ink-11 transition-colors"
          >
            Marcar todas como lidas
          </button>
        )}
      </div>

      {isLoading && itens.length === 0 ? (
        <div aria-busy="true" aria-label="Carregando notificações">
          <SkeletonPanelRows rows={3} />
        </div>
      ) : itens.length === 0 ? (
        <div className="px-4 py-6 text-center">
          <p className="text-caption text-ink-7">
            Nenhuma notificação — aprovações de clientes e mensagens novas
            aparecem aqui.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line-soft max-h-80 overflow-y-auto">
          {itens.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => openItem(n)}
              className={`w-full text-left px-4 py-3 flex items-start gap-2.5 transition-colors hover:bg-ink-1 ${
                n.lida ? 'opacity-70' : ''
              }`}
            >
              <span
                aria-hidden="true"
                className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                  n.lida ? 'bg-ink-3' : 'bg-blue'
                }`}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-body text-ink-12 font-medium truncate">
                  {n.titulo}
                </span>
                {n.corpo && (
                  <span className="block text-micro text-ink-7 truncate">{n.corpo}</span>
                )}
                <span className="block text-meta text-ink-7 mt-0.5">
                  {fmtDateBR(n.criado_em, 'relative')}
                </span>
              </span>
              {n.lida ? null : <span className="sr-only">não lida</span>}
            </button>
          ))}
        </div>
      )}
    </Popover>
  )
}
