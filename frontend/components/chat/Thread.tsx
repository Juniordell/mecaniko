'use client'

import { useEffect, useRef, useState } from 'react'
import {
  sendChatMessage,
  sendChatTemplate,
  markChatRead,
  type ChatMessage,
} from '@/lib/api'
import {
  useChatThread,
  mutateChatThread,
  mutateChatInbox,
  mutateChatUnread,
} from '@/lib/cache'
import { Avatar, fmtPhone } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { Tag } from '@/components/primitives/Tag'
import { Callout } from '@/components/primitives/Callout'
import { SkeletonChatThread } from '@/components/primitives/Skeleton'
import { MessageBubble } from './MessageBubble'
import { ComposeBox } from './ComposeBox'
import { TemplatePicker } from './TemplatePicker'

interface Props {
  clienteId: string | null
  onBack?: () => void
}

interface Pending {
  tempId: string
  body: string
  sentAt: string
  status: 'queued' | 'failed'
}

function fmtDayLabel(d: Date): string {
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Hoje'
  if (d.toDateString() === yesterday.toDateString()) return 'Ontem'
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })
}

const pendingToMessage = (p: Pending): ChatMessage => ({
  id: p.tempId,
  direction: 'outbound',
  body: p.body,
  status: p.status,
  status_at: null,
  template_name: null,
  os_id: null,
  sent_at: p.sentAt,
  read_by_at: null,
})

export function Thread({ clienteId, onBack }: Props) {
  const { data: thread, isLoading } = useChatThread(clienteId)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [templateError, setTemplateError] = useState<string | null>(null)
  const [pending, setPending] = useState<Pending[]>([])
  const [showNewPill, setShowNewPill] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const atBottomRef = useRef(true)
  const firstLoadRef = useRef(true)
  const tmpCounter = useRef(0)

  // Reset per-conversation transient state when switching threads.
  useEffect(() => {
    setPending([])
    setTemplateError(null)
    setShowNewPill(false)
    firstLoadRef.current = true
    atBottomRef.current = true
  }, [clienteId])

  // Mark unread on open
  useEffect(() => {
    if (!clienteId) return
    void markChatRead(clienteId).then(() => {
      void mutateChatInbox()
      void mutateChatUnread()
    })
  }, [clienteId])

  const merged: ChatMessage[] = thread
    ? [...thread.messages, ...pending.map(pendingToMessage)]
    : []

  // Scroll manager: only auto-scroll when the user is already at the
  // bottom; otherwise surface a "novas mensagens" pill so a background
  // poll never yanks them away from history they're reading.
  useEffect(() => {
    if (!merged.length) return
    if (atBottomRef.current) {
      bottomRef.current?.scrollIntoView({
        behavior: firstLoadRef.current ? 'auto' : 'smooth',
      })
      firstLoadRef.current = false
    } else {
      setShowNewPill(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [merged.length])

  function onScroll() {
    const el = scrollRef.current
    if (!el) return
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight
    atBottomRef.current = dist < 80
    if (atBottomRef.current) setShowNewPill(false)
  }

  function jumpToBottom() {
    atBottomRef.current = true
    setShowNewPill(false)
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  function doSend(body: string, existingId?: string) {
    if (!clienteId) return
    const tempId = existingId ?? `tmp-${tmpCounter.current++}`
    atBottomRef.current = true
    setPending((prev) => {
      const rest = prev.filter((p) => p.tempId !== tempId)
      return [...rest, { tempId, body, sentAt: new Date().toISOString(), status: 'queued' }]
    })
    sendChatMessage(clienteId, body)
      .then(() => {
        setPending((prev) => prev.filter((p) => p.tempId !== tempId))
        void mutateChatThread(clienteId)
        void mutateChatInbox()
      })
      .catch(() => {
        setPending((prev) =>
          prev.map((p) => (p.tempId === tempId ? { ...p, status: 'failed' } : p)),
        )
      })
  }

  async function handleSendTemplate(
    templateKey: string,
    variables: Record<string, string>,
  ) {
    if (!clienteId) return
    setTemplateError(null)
    try {
      await sendChatTemplate(clienteId, templateKey, variables)
      await mutateChatThread(clienteId)
      void mutateChatInbox()
    } catch (e) {
      setTemplateError(e instanceof Error ? e.message : 'Falha ao enviar o template.')
    }
  }

  if (!clienteId) {
    return (
      <div className="flex-1 flex items-center justify-center text-ink-7">
        <div className="text-center">
          <div className="text-h3 font-semibold text-ink-12">Selecione uma conversa</div>
          <div className="text-caption mt-1">
            As conversas com seus clientes via WhatsApp aparecem aqui.
          </div>
        </div>
      </div>
    )
  }

  if (isLoading || !thread) {
    return <SkeletonChatThread />
  }

  // Group by day for separators; compute per-message showMeta (only the
  // last of a consecutive same-direction run shows time + receipt).
  const groups: Array<{ day: string; items: Array<{ m: ChatMessage; showMeta: boolean }> }> = []
  merged.forEach((m, i) => {
    const dayKey = new Date(m.sent_at).toDateString()
    const next = merged[i + 1]
    const lastOfRun =
      !next ||
      next.direction !== m.direction ||
      new Date(next.sent_at).toDateString() !== dayKey
    const g = groups[groups.length - 1]
    if (!g || g.day !== dayKey) groups.push({ day: dayKey, items: [{ m, showMeta: lastOfRun }] })
    else g.items.push({ m, showMeta: lastOfRun })
  })

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <div className="border-b border-line bg-surface px-4 py-3 flex items-center gap-3">
        {onBack && (
          <button type="button" onClick={onBack} className="icon-btn md:hidden" aria-label="Voltar">
            <Icon name="chevron-left" size={20} aria-hidden />
          </button>
        )}
        <Avatar name={thread.cliente_nome} size="md" />
        <div className="flex-1 min-w-0">
          <div className="text-body font-semibold text-ink-12">{thread.cliente_nome}</div>
          <div className="text-meta text-ink-7 font-mono">{fmtPhone(thread.cliente_telefone)}</div>
        </div>
        <Tag tone={thread.within_window ? 'success' : 'neutral'}>
          {thread.within_window ? 'Janela 24h aberta' : 'Fora da janela'}
        </Tag>
      </div>

      {/* Messages */}
      <div ref={scrollRef} onScroll={onScroll} className="relative flex-1 overflow-y-auto p-4 bg-bg">
        {groups.length === 0 ? (
          <div className="text-center text-caption text-ink-7 py-8">
            Nenhuma mensagem ainda. Envie a primeira ou aguarde o cliente responder.
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.day} className="space-y-1.5 mb-1.5">
              <div className="sticky top-0 z-sticky flex items-center justify-center py-1.5 pointer-events-none">
                <span className="text-meta text-ink-7 bg-surface border border-line rounded-mk-pill px-2 py-0.5 shadow-mk-xs">
                  {fmtDayLabel(new Date(group.day))}
                </span>
              </div>
              {group.items.map(({ m, showMeta }) => (
                <MessageBubble
                  key={m.id}
                  m={m}
                  showMeta={showMeta}
                  onRetry={
                    m.direction === 'outbound' &&
                    (m.status === 'failed' || m.status === 'undelivered')
                      ? () => doSend(m.body, m.id.startsWith('tmp-') ? m.id : undefined)
                      : undefined
                  }
                />
              ))}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {showNewPill && (
        <div className="relative">
          <button
            type="button"
            onClick={jumpToBottom}
            className="absolute -top-12 left-1/2 -translate-x-1/2 btn btn--primary btn--sm shadow-mk-md"
          >
            <Icon name="chevron-down" size={14} aria-hidden />
            Novas mensagens
          </button>
        </div>
      )}

      {templateError && (
        <div className="px-4 pt-2">
          <Callout tone="danger" live>
            {templateError}
          </Callout>
        </div>
      )}

      <ComposeBox
        withinWindow={thread.within_window}
        onSend={doSend}
        onOpenTemplates={() => setTemplatesOpen(true)}
      />

      <TemplatePicker
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onSend={handleSendTemplate}
      />
    </div>
  )
}
