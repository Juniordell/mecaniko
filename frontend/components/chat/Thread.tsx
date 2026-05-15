'use client'

import { useEffect, useRef, useState } from 'react'
import {
  sendChatMessage,
  sendChatTemplate,
  markChatRead,
} from '@/lib/api'
import {
  useChatThread,
  mutateChatThread,
  mutateChatInbox,
  mutateChatUnread,
} from '@/lib/cache'
import { Avatar, fmtPhone } from '@/components/primitives/Design'
import { MessageBubble } from './MessageBubble'
import { ComposeBox } from './ComposeBox'
import { TemplatePicker } from './TemplatePicker'

interface Props {
  clienteId: string | null
  onBack?: () => void
}

function fmtDayLabel(d: Date): string {
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Hoje'
  if (d.toDateString() === yesterday.toDateString()) return 'Ontem'
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })
}

export function Thread({ clienteId, onBack }: Props) {
  const { data: thread, isLoading } = useChatThread(clienteId)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (thread?.messages.length) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [thread?.messages.length])

  // Mark unread on open
  useEffect(() => {
    if (!clienteId) return
    void markChatRead(clienteId).then(() => {
      void mutateChatInbox()
      void mutateChatUnread()
    })
  }, [clienteId])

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
    return (
      <div className="flex-1 flex items-center justify-center text-ink-7">
        Carregando…
      </div>
    )
  }

  async function handleSend(body: string) {
    setError(null)
    try {
      await sendChatMessage(clienteId!, body)
      await mutateChatThread(clienteId!)
      void mutateChatInbox()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  async function handleSendTemplate(
    templateKey: string,
    variables: Record<string, string>,
  ) {
    setError(null)
    try {
      await sendChatTemplate(clienteId!, templateKey, variables)
      await mutateChatThread(clienteId!)
      void mutateChatInbox()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  // Group messages by day for date separators
  const grouped: Array<{ day: string; items: typeof thread.messages }> = []
  for (const m of thread.messages) {
    const dayKey = new Date(m.sent_at).toDateString()
    const last = grouped[grouped.length - 1]
    if (!last || last.day !== dayKey) {
      grouped.push({ day: dayKey, items: [m] })
    } else {
      last.items.push(m)
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <div className="border-b border-line bg-surface px-4 py-3 flex items-center gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="icon-btn md:hidden"
            aria-label="Voltar"
          >
            ‹
          </button>
        )}
        <Avatar name={thread.cliente_nome} size="md" />
        <div className="flex-1 min-w-0">
          <div className="text-body font-semibold text-ink-12">{thread.cliente_nome}</div>
          <div className="text-meta text-ink-7 font-mono">
            {fmtPhone(thread.cliente_telefone)}
          </div>
        </div>
        {thread.within_window ? (
          <span className="text-meta text-green-deep bg-green-soft px-2 py-1 rounded-mk-sm">
            Janela 24h aberta
          </span>
        ) : (
          <span className="text-meta text-ink-7 bg-ink-2 px-2 py-1 rounded-mk-sm">
            Fora da janela
          </span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 bg-bg space-y-3">
        {grouped.length === 0 ? (
          <div className="text-center text-caption text-ink-7 py-8">
            Nenhuma mensagem ainda. Envie a primeira ou aguarde o cliente responder.
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.day} className="space-y-2">
              <div className="flex items-center justify-center my-3">
                <span className="text-meta text-ink-7 bg-surface border border-line rounded-mk-pill px-2 py-0.5">
                  {fmtDayLabel(new Date(group.day))}
                </span>
              </div>
              {group.items.map((m) => (
                <MessageBubble key={m.id} m={m} />
              ))}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="px-4 py-2 text-caption text-red bg-red-soft border-t border-red-deep/20">
          {error}
        </div>
      )}

      <ComposeBox
        withinWindow={thread.within_window}
        onSend={handleSend}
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
