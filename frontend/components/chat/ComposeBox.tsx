'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/primitives/Button'
import { Icon } from '@/components/primitives/Icon'

interface Props {
  withinWindow: boolean
  /** Fire-and-forget: the message becomes an optimistic bubble in the
   *  thread immediately, so the composer clears on send and a failure is
   *  surfaced on the bubble (tap-to-retry), never by losing typed text. */
  onSend: (body: string) => void
  onOpenTemplates: () => void
  disabled?: boolean
}

const MAX_TEXTAREA_PX = 160

export function ComposeBox({ withinWindow, onSend, onOpenTemplates, disabled }: Props) {
  const [body, setBody] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)

  function autosize() {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, MAX_TEXTAREA_PX) + 'px'
  }

  function send() {
    const trimmed = body.trim()
    if (!trimmed || !withinWindow || disabled) return
    // Clear immediately — the text is now an optimistic bubble upstream.
    setBody('')
    requestAnimationFrame(() => {
      if (ref.current) ref.current.style.height = 'auto'
    })
    onSend(trimmed)
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends; Shift+Enter inserts a newline — the messaging-app norm.
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="border-t border-line bg-surface p-3">
      {!withinWindow && (
        <div className="text-meta text-ink-7 mb-2 flex items-center gap-2">
          <Icon name="alert-triangle" size={14} aria-hidden />
          <span>
            Fora da janela de 24h. O WhatsApp não permite mensagem livre — use um
            template aprovado.
          </span>
        </div>
      )}
      <div className="flex gap-2 items-end">
        <textarea
          ref={ref}
          value={body}
          onChange={(e) => { setBody(e.target.value); autosize() }}
          onKeyDown={handleKey}
          rows={1}
          disabled={!withinWindow || disabled}
          aria-label="Mensagem"
          placeholder={withinWindow ? 'Digite uma mensagem…' : 'Use o botão Templates'}
          className="flex-1 textarea resize-none disabled:opacity-50 min-h-control-lg"
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onOpenTemplates}
          disabled={disabled}
          title="Enviar template aprovado"
          iconLeft={<Icon name="file" size={14} aria-hidden />}
        >
          <span className="hidden sm:inline">Templates</span>
        </Button>
        <Button
          type="button"
          onClick={send}
          disabled={!body.trim() || !withinWindow || disabled}
          aria-label="Enviar mensagem"
          iconLeft={<Icon name="send" size={14} aria-hidden />}
        >
          <span className="hidden sm:inline">Enviar</span>
        </Button>
      </div>
    </div>
  )
}
