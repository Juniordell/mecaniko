'use client'

import { useState } from 'react'
import { useChatInbox } from '@/lib/cache'
import { ConversationRow } from '@/components/chat/ConversationRow'
import { Thread } from '@/components/chat/Thread'

export default function ChatPage() {
  const { data: inbox = [], isLoading } = useChatInbox()
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const filtered = query.trim()
    ? inbox.filter(
        (c) =>
          c.cliente_nome.toLowerCase().includes(query.toLowerCase()) ||
          c.cliente_telefone.includes(query) ||
          c.last_message_body.toLowerCase().includes(query.toLowerCase()),
      )
    : inbox

  // Desktop: split. Mobile: when a conversation is selected, hide inbox.
  const showInboxOnMobile = !selected

  return (
    <div className="flex h-[calc(100vh-52px)] md:h-[calc(100vh-52px)] bg-surface">
      {/* Inbox column */}
      <div
        className={
          'w-full md:w-80 border-r border-line flex flex-col bg-surface ' +
          (showInboxOnMobile ? 'flex' : 'hidden md:flex')
        }
      >
        <div className="p-3 border-b border-line">
          <h1 className="text-h3 font-bold text-ink-12 mb-2">Conversas</h1>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar cliente ou número"
            className="input"
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading && (
            <div className="p-4 text-caption text-ink-7">Carregando…</div>
          )}
          {!isLoading && filtered.length === 0 && (
            <div className="p-6 text-center">
              <div className="text-body text-ink-12 font-semibold">
                {query ? 'Nada encontrado' : 'Nenhuma conversa ainda'}
              </div>
              <div className="text-caption text-ink-7 mt-1">
                {query
                  ? 'Tente outro termo de busca.'
                  : 'Quando você enviar o primeiro orçamento ou o cliente responder, aparece aqui.'}
              </div>
            </div>
          )}
          {filtered.map((entry) => (
            <ConversationRow
              key={entry.cliente_id}
              entry={entry}
              active={selected === entry.cliente_id}
              onClick={() => setSelected(entry.cliente_id)}
            />
          ))}
        </div>
      </div>

      {/* Thread column */}
      <div
        className={
          'flex-1 flex-col min-w-0 ' +
          (!showInboxOnMobile ? 'flex' : 'hidden md:flex')
        }
      >
        <Thread clienteId={selected} onBack={() => setSelected(null)} />
      </div>
    </div>
  )
}
