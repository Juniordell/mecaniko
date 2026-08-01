'use client'

import { useEffect, useState } from 'react'
import { Modal } from '@/components/primitives/Modal'
import { Button } from '@/components/primitives/Button'
import { FormField } from '@/components/primitives/FormField'

/** Substitute {N} placeholders with the filled values; unfilled ones fall
 *  back to a bracketed hint so the preview reads naturally. */
function renderPreview(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{(\d+)\}/g, (_, n: string) => {
    const v = (vars[n] ?? '').trim()
    return v.length ? v : '…'
  })
}

interface TemplateVar {
  key: string  // matches placeholder index in _MESSAGES: '1', '2', '3'…
  label: string
  placeholder?: string
}

interface Template {
  key: string
  label: string
  preview: string
  vars: TemplateVar[]
}

// Mirror of _MESSAGES in src/mecaniko/whatsapp.py. The `vars` list describes
// each placeholder the template has, in order. Backend's _render_body
// substitutes `{N}` from the variables map; an empty map leaves the
// placeholder literal, which is what the customer ends up seeing in
// WhatsApp — so we collect inputs for each var here before sending.
const TEMPLATES: Template[] = [
  {
    key: 'os_chegada_confirmada',
    label: 'Chegada confirmada',
    preview: 'Olá! Confirmamos a chegada do {2} na {1}. Em breve iniciaremos o diagnóstico. 🔧',
    vars: [
      { key: '1', label: 'Nome da oficina', placeholder: 'Oficina do Zé' },
      { key: '2', label: 'Veículo', placeholder: 'Fiat Uno ABC-1234' },
    ],
  },
  {
    key: 'os_aprovacao_confirmada',
    label: 'Aprovação confirmada',
    preview: 'Orçamento aprovado! ✅ Vamos iniciar o serviço no {1}. Total aprovado: {2}.',
    vars: [
      { key: '1', label: 'Veículo', placeholder: 'Fiat Uno' },
      { key: '2', label: 'Total aprovado', placeholder: 'R$ 450,00' },
    ],
  },
  {
    key: 'os_diagnostico_iniciado',
    label: 'Serviço iniciado',
    preview: 'Serviço iniciado no {1} pelo mecânico {2}. Avisaremos quando concluído. 🔧',
    vars: [
      { key: '1', label: 'Veículo', placeholder: 'Fiat Uno' },
      { key: '2', label: 'Mecânico', placeholder: 'João' },
    ],
  },
  {
    key: 'os_veiculo_pronto',
    label: 'Veículo pronto',
    preview: 'Seu {1} está pronto! 🎉 Total: {2}. Pode buscar quando quiser.',
    vars: [
      { key: '1', label: 'Veículo', placeholder: 'Fiat Uno' },
      { key: '2', label: 'Total', placeholder: 'R$ 450,00' },
    ],
  },
  {
    key: 'os_pagamento_confirmado',
    label: 'Pagamento confirmado',
    preview: 'Pagamento de {1} confirmado. ✅ Obrigado pela confiança! Até a próxima.',
    vars: [
      { key: '1', label: 'Valor pago', placeholder: 'R$ 450,00' },
    ],
  },
  {
    key: 'os_lembrete_revisao',
    label: 'Lembrete de revisão',
    preview: 'Olá! Já faz {2} dias desde a última visita do seu {1}. Que tal agendar uma revisão preventiva? 🔧',
    vars: [
      { key: '1', label: 'Veículo', placeholder: 'Fiat Uno' },
      { key: '2', label: 'Dias desde a última visita', placeholder: '90' },
    ],
  },
]

interface Props {
  open: boolean
  onClose: () => void
  onSend: (templateKey: string, variables: Record<string, string>) => Promise<void> | void
}

export function TemplatePicker({ open, onClose, onSend }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const [vars, setVars] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)

  // Reset transient state when the modal is reopened for a new flow.
  useEffect(() => {
    if (!open) {
      setSelected(null)
      setVars({})
      setSending(false)
    }
  }, [open])

  const selectedTemplate = selected ? TEMPLATES.find((t) => t.key === selected) : null
  const requiredVars = selectedTemplate?.vars ?? []
  const allFilled = requiredVars.every((v) => (vars[v.key] ?? '').trim().length > 0)

  async function confirm() {
    if (!selected || !allFilled || sending) return
    setSending(true)
    try {
      await onSend(selected, vars)
      setSelected(null)
      setVars({})
      onClose()
    } finally {
      setSending(false)
    }
  }

  function selectTemplate(key: string) {
    setSelected(key)
    setVars({})
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        setSelected(null)
        setVars({})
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
            disabled={!selected || !allFilled || sending}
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
              onChange={() => selectTemplate(t.key)}
              className="mt-0.5 cursor-pointer"
            />
            <div className="flex-1 min-w-0">
              <div className="text-body font-medium text-ink-12">{t.label}</div>
              <div className="text-caption text-ink-7 mt-0.5">{t.preview}</div>
            </div>
          </label>
        ))}
      </div>

      {selectedTemplate && requiredVars.length > 0 && (
        <div className="mt-4 pt-4 border-t border-line-soft space-y-3">
          <p className="text-caption font-semibold text-ink-12">
            Preencha os valores antes de enviar:
          </p>
          {requiredVars.map((v) => (
            <FormField key={v.key} label={v.label}>
              <input
                className="input"
                value={vars[v.key] ?? ''}
                onChange={(e) => setVars((prev) => ({ ...prev, [v.key]: e.target.value }))}
                placeholder={v.placeholder}
                required
              />
            </FormField>
          ))}
        </div>
      )}

      {selectedTemplate && (
        <div className="mt-4 pt-4 border-t border-line-soft">
          <p className="text-meta font-semibold text-ink-7 uppercase mb-2">Prévia da mensagem</p>
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-mk-md rounded-tr-sm bg-ink-12 text-white px-3 py-2 text-body whitespace-pre-wrap break-words shadow-mk-xs">
              {renderPreview(selectedTemplate.preview, vars)}
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
