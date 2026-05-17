'use client'

import { useState } from 'react'
import { useChatInbox } from '@/lib/cache'
import { ConversationRow } from '@/components/chat/ConversationRow'
import { Thread } from '@/components/chat/Thread'
import { SearchInput } from '@/components/primitives/Layout'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { Skeleton } from '@/components/primitives/Skeleton'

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
          <SearchInput
            label="Buscar conversa por cliente ou número"
            placeholder="Buscar cliente ou número"
            value={query}
            onChange={setQuery}
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading && (
            <div className="p-3 space-y-2" aria-busy="true" aria-label="Carregando conversas">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton key={i} height={52} rounded="md" />
              ))}
            </div>
          )}
          {!isLoading && filtered.length === 0 && (
            <EmptyState
              icon={EmptyIcon.inbox}
              title={query ? 'Nada encontrado' : 'Nenhuma conversa ainda'}
              description={
                query
                  ? 'Tente outro termo de busca.'
                  : 'Quando você enviar o primeiro orçamento ou o cliente responder, aparece aqui.'
              }
            />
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
