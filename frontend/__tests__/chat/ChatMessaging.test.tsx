import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MessageBubble } from '@/components/chat/MessageBubble'
import { ComposeBox } from '@/components/chat/ComposeBox'
import { Thread } from '@/components/chat/Thread'
import type { ChatMessage, ChatThread } from '@/lib/api'

// jsdom has no scrollIntoView
beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

const msg = (over: Partial<ChatMessage>): ChatMessage => ({
  id: 'm1',
  direction: 'outbound',
  body: 'Olá',
  status: 'sent',
  status_at: null,
  template_name: null,
  os_id: null,
  sent_at: '2026-08-01T12:00:00Z',
  read_by_at: null,
  ...over,
})

describe('MessageBubble receipts', () => {
  it('labels each outbound status in pt-BR (no glyphs)', () => {
    const { rerender } = render(<MessageBubble m={msg({ status: 'read' })} />)
    expect(screen.getByLabelText('Lida')).toBeInTheDocument()
    rerender(<MessageBubble m={msg({ status: 'sent' })} />)
    expect(screen.getByLabelText('Enviada')).toBeInTheDocument()
    rerender(<MessageBubble m={msg({ status: 'queued' })} />)
    expect(screen.getByLabelText('Enviando')).toBeInTheDocument()
  })

  it('shows a tap-to-retry affordance on a failed outbound message', async () => {
    const onRetry = vi.fn()
    render(<MessageBubble m={msg({ status: 'failed' })} onRetry={onRetry} />)
    const retry = screen.getByRole('button', { name: /não enviou/i })
    await userEvent.click(retry)
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('hides time + receipt when showMeta is false (grouped run)', () => {
    render(<MessageBubble m={msg({ status: 'read' })} showMeta={false} />)
    expect(screen.queryByLabelText('Lida')).not.toBeInTheDocument()
  })
})

describe('ComposeBox', () => {
  it('sends on Enter, newline on Shift+Enter, and clears on send', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    render(<ComposeBox withinWindow onSend={onSend} onOpenTemplates={() => {}} />)
    const ta = screen.getByLabelText('Mensagem') as HTMLTextAreaElement
    await user.type(ta, 'primeira')
    await user.keyboard('{Shift>}{Enter}{/Shift}')
    expect(onSend).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(onSend).toHaveBeenCalledWith('primeira')
    expect(ta.value).toBe('')
  })
})

vi.mock('@/lib/cache', () => ({
  useChatThread: vi.fn(),
  mutateChatThread: vi.fn(),
  mutateChatInbox: vi.fn(),
  mutateChatUnread: vi.fn(),
}))
vi.mock('@/lib/api', async (orig) => ({
  ...(await orig<typeof import('@/lib/api')>()),
  sendChatMessage: vi.fn(),
  sendChatTemplate: vi.fn(),
  markChatRead: vi.fn(() => Promise.resolve()),
}))

import { useChatThread } from '@/lib/cache'
import { sendChatMessage } from '@/lib/api'

const thread: ChatThread = {
  cliente_id: 'c1',
  cliente_nome: 'João',
  cliente_telefone: '5551999999999',
  messages: [],
  within_window: true,
  last_inbound_at: null,
}

describe('Thread — optimistic send', () => {
  beforeEach(() => {
    vi.mocked(useChatThread).mockReturnValue({ data: thread, isLoading: false } as ReturnType<typeof useChatThread>)
    vi.mocked(sendChatMessage).mockReset()
  })

  it('on send failure keeps the message as a failed bubble with retry (text not lost)', async () => {
    const user = userEvent.setup()
    vi.mocked(sendChatMessage).mockRejectedValue(new Error('boom'))
    render(<Thread clienteId="c1" />)

    const ta = screen.getByLabelText('Mensagem') as HTMLTextAreaElement
    await user.type(ta, 'mensagem teste')
    await user.keyboard('{Enter}')

    // composer cleared (text now lives in the bubble, not lost)
    expect(ta.value).toBe('')
    // the message survives as a bubble with a retry affordance
    expect(await screen.findByText('mensagem teste')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /não enviou/i })).toBeInTheDocument()
    expect(sendChatMessage).toHaveBeenCalledWith('c1', 'mensagem teste')
  })

  it('on success clears the optimistic bubble and revalidates', async () => {
    const user = userEvent.setup()
    vi.mocked(sendChatMessage).mockResolvedValue({ sent: true, message_sid: 'sid1' })
    const { mutateChatThread } = await import('@/lib/cache')
    render(<Thread clienteId="c1" />)

    await user.type(screen.getByLabelText('Mensagem'), 'oi')
    await user.keyboard('{Enter}')

    await waitFor(() => expect(sendChatMessage).toHaveBeenCalledWith('c1', 'oi'))
    await waitFor(() => expect(mutateChatThread).toHaveBeenCalledWith('c1'))
  })
})
