'use client'

import { useEffect, useRef, useState } from 'react'
import { useChatInbox } from '@/lib/cache'
import { ConversationRow } from '@/components/chat/ConversationRow'
import { Thread } from '@/components/chat/Thread'
import { SearchInput } from '@/components/primitives/Layout'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { SkeletonChatInbox } from '@/components/primitives/Skeleton'

export default function ChatPage() {
  const { data: inbox = [], isLoading } = useChatInbox()
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const [kbIdx, setKbIdx] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  const filtered = query.trim()
    ? inbox.filter(
        (c) =>
          c.cliente_nome.toLowerCase().includes(query.toLowerCase()) ||
          c.cliente_telefone.includes(query) ||
          c.last_message_body.toLowerCase().includes(query.toLowerCase()),
      )
    : inbox

  // Keep the virtual-focus index in range as the (polled/filtered) list shifts.
  useEffect(() => {
    setKbIdx((i) => Math.min(Math.max(i, 0), Math.max(filtered.length - 1, 0)))
  }, [filtered.length])

  function onListKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (filtered.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setKbIdx((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setKbIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setKbIdx(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setKbIdx(filtered.length - 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      const c = filtered[kbIdx]
      if (c) setSelected(c.cliente_id)
    }
  }

  // Keep the virtually-focused row visible.
  useEffect(() => {
    listRef.current
      ?.querySelector(`#chat-opt-${filtered[kbIdx]?.cliente_id}`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [kbIdx, filtered])

  // Desktop: split. Mobile: when a conversation is selected, hide inbox.
  const showInboxOnMobile = !selected

  return (
    <div className="chat-shell bg-surface">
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

        <div
          ref={listRef}
          role="listbox"
          aria-label="Conversas"
          tabIndex={filtered.length ? 0 : -1}
          aria-activedescendant={
            filtered.length ? `chat-opt-${filtered[kbIdx]?.cliente_id}` : undefined
          }
          onKeyDown={onListKeyDown}
          className="flex-1 overflow-y-auto focus:outline-none"
        >
          {isLoading && (
            <div aria-busy="true" aria-label="Carregando conversas">
              <SkeletonChatInbox />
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
          {filtered.map((entry, i) => (
            <ConversationRow
              key={entry.cliente_id}
              id={`chat-opt-${entry.cliente_id}`}
              entry={entry}
              active={selected === entry.cliente_id}
              kbFocused={i === kbIdx}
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
