'use client'

import { useState } from 'react'
import { Modal } from '@/components/primitives/Modal'
import { Button } from '@/components/primitives/Button'

interface Template {
  key: string
  label: string
  preview: string  // example rendering with placeholder values
}

// Mirror of _MESSAGES in src/mecaniko/whatsapp.py — kept here as display
// metadata. The actual body is rendered server-side from variables,
// so the preview is illustrative only.
const TEMPLATES: Template[] = [
  {
    key: 'os_chegada_confirmada',
    label: 'Chegada confirmada',
    preview: 'Olá! Confirmamos a chegada do seu veículo na oficina. Em breve iniciaremos o diagnóstico. 🔧',
  },
  {
    key: 'os_aprovacao_link',
    label: 'Enviar orçamento (link de aprovação)',
    preview: 'Seu orçamento está pronto. Acesse o link para aprovar item por item.',
  },
  {
    key: 'os_aprovacao_confirmada',
    label: 'Aprovação confirmada',
    preview: 'Orçamento aprovado! ✅ Vamos iniciar o serviço.',
  },
  {
    key: 'os_diagnostico_iniciado',
    label: 'Serviço iniciado',
    preview: 'Serviço iniciado pelo mecânico. Avisaremos quando concluído. 🔧',
  },
  {
    key: 'os_veiculo_pronto',
    label: 'Veículo pronto',
    preview: 'Seu veículo está pronto! 🎉 Pode buscar quando quiser.',
  },
  {
    key: 'os_pagamento_confirmado',
    label: 'Pagamento confirmado',
    preview: 'Pagamento confirmado. ✅ Obrigado pela confiança!',
  },
  {
    key: 'os_lembrete_revisao',
    label: 'Lembrete de revisão',
    preview: 'Já faz alguns dias desde a última visita. Que tal agendar uma revisão preventiva? 🔧',
  },
]

interface Props {
  open: boolean
  onClose: () => void
  onSend: (templateKey: string) => Promise<void> | void
}

export function TemplatePicker({ open, onClose, onSend }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function confirm() {
    if (!selected || sending) return
    setSending(true)
    try {
      await onSend(selected)
      setSelected(null)
      onClose()
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        setSelected(null)
        onClose()
      }}
      title="Enviar template aprovado"
      subtitle="Templates pré-aprovados pelo WhatsApp. Funcionam fora da janela de 24h."
      footer={
        <>
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            type="button"
            onClick={confirm}
            disabled={!selected || sending}
            loading={sending}
          >
            Enviar
          </Button>
        </>
      }
    >
      <div className="space-y-1.5">
        {TEMPLATES.map((t) => (
          <label
            key={t.key}
            className={
              'flex items-start gap-3 p-3 rounded-mk-md cursor-pointer transition-colors border ' +
              (selected === t.key
                ? 'bg-surface-2 border-ink-12'
                : 'border-line hover:bg-surface-2')
            }
          >
            <input
              type="radio"
              name="template"
              value={t.key}
              checked={selected === t.key}
              onChange={() => setSelected(t.key)}
              className="mt-0.5 cursor-pointer"
            />
            <div className="flex-1 min-w-0">
              <div className="text-body font-medium text-ink-12">{t.label}</div>
              <div className="text-caption text-ink-7 mt-0.5">{t.preview}</div>
            </div>
          </label>
        ))}
      </div>
    </Modal>
  )
}
