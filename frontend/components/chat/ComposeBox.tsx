'use client'

import { useState } from 'react'

interface Props {
  withinWindow: boolean
  onSend: (body: string) => Promise<void> | void
  onOpenTemplates: () => void
  disabled?: boolean
}

export function ComposeBox({ withinWindow, onSend, onOpenTemplates, disabled }: Props) {
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSend() {
    const trimmed = body.trim()
    if (!trimmed || sending || disabled) return
    setSending(true)
    try {
      await onSend(trimmed)
      setBody('')
    } finally {
      setSending(false)
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Cmd/Ctrl+Enter envia. Enter sozinho quebra linha (espaço pra parágrafo).
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      void handleSend()
    }
  }

  return (
    <div className="border-t border-line bg-surface p-3">
      {!withinWindow && (
        <div className="text-meta text-ink-7 mb-2 flex items-center gap-2">
          <span aria-hidden>⚠</span>
          <span>
            Fora da janela de 24h. WhatsApp não permite mensagem livre — use um
            template aprovado.
          </span>
        </div>
      )}
      <div className="flex gap-2 items-end">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={handleKey}
          rows={2}
          disabled={!withinWindow || disabled}
          placeholder={
            withinWindow
              ? 'Digite uma mensagem… (⌘/Ctrl+Enter envia)'
              : 'Use o botão Templates →'
          }
          className="flex-1 textarea resize-none disabled:opacity-50"
        />
        <div className="flex flex-col gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenTemplates}
            disabled={disabled}
            className="btn btn--ghost btn--sm"
            title="Enviar template aprovado"
          >
            Templates
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={!body.trim() || !withinWindow || sending || disabled}
            className="btn btn--primary btn--sm"
          >
            {sending ? 'Enviando…' : 'Enviar'}
          </button>
        </div>
      </div>
    </div>
  )
}
