'use client'

import { useState } from 'react'
import type { AprovacaoView as AprovacaoData } from '@/lib/types'
import { submitAprovacao } from '@/lib/api'
import { FormField } from '@/components/primitives/FormField'
import { FormAlert } from '@/components/primitives/Form'
import { Button } from '@/components/primitives/Button'
import { Icon } from '@/components/primitives/Icon'
import { fmtBR, fmtDateBR } from '@/components/primitives/Design'

interface Props {
  token: string
  data: AprovacaoData
}

/* Workshop brand leads the page — this is what the customer must trust.
   Falls back to a neutral title when the oficina hasn't set a name/logo,
   so an unconfigured shop never reads as a stranger billing the customer. */
function WorkshopHeader({ data }: { data: AprovacaoData }) {
  return (
    <div className="flex items-center gap-3">
      {data.oficina_logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={data.oficina_logo_url}
          alt={data.oficina_nome ?? 'Logo da oficina'}
          referrerPolicy="no-referrer"
          className="w-14 h-14 rounded-mk-md border border-line bg-surface object-contain shrink-0"
        />
      ) : (
        <div className="w-14 h-14 rounded-mk-md border border-line bg-surface-2 flex items-center justify-center text-ink-6 shrink-0">
          <Icon name="wrench" size={24} />
        </div>
      )}
      <div className="min-w-0">
        {data.oficina_nome ? (
          <p className="text-h3 font-bold text-ink-12 leading-tight truncate">
            {data.oficina_nome}
          </p>
        ) : (
          <p className="text-h3 font-bold text-ink-12 leading-tight">Sua oficina</p>
        )}
        <p className="text-caption text-ink-7 mt-0.5">Orçamento para sua aprovação</p>
      </div>
    </div>
  )
}

function TrustFooter({ data }: { data: AprovacaoData }) {
  return (
    <div className="flex items-start gap-2 px-1 text-caption text-ink-7 leading-relaxed">
      <span className="text-green shrink-0 mt-0.5">
        <Icon name="check-circle" size={14} />
      </span>
      <span>
        Aprovação segura enviada por {data.oficina_nome ?? 'sua oficina'}. Em
        caso de dúvida sobre este orçamento, fale diretamente com a oficina
        antes de aprovar.
      </span>
    </div>
  )
}

export function AprovacaoView({ token, data }: Props) {
  const [selected, setSelected] = useState<Set<string>>(
    new Set(data.itens.map((i) => i.id)),
  )
  const [assinatura, setAssinatura] = useState('')
  const [consent, setConsent] = useState(false)
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
  const [aprovadoEm, setAprovadoEm] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  const total = data.itens
    .filter((i) => selected.has(i.id))
    .reduce((s, i) => s + Number(i.valor_total), 0)

  const submit = async () => {
    if (!assinatura.trim() || !consent) return
    setStatus('submitting')
    setErrorMsg('')
    try {
      const res = await submitAprovacao(token, {
        itens_aprovados: Array.from(selected),
        assinatura_digital: assinatura,
      })
      setAprovadoEm(res.aprovado_em)
      setStatus('done')
    } catch {
      setErrorMsg('Não foi possível registrar a aprovação. Tente novamente em instantes.')
      setStatus('error')
    }
  }

  // Success — just approved in this session.
  if (status === 'done') {
    return (
      <div className="space-y-6">
        <WorkshopHeader data={data} />
        <div className="text-center py-12 space-y-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-green-soft flex items-center justify-center text-green">
            <Icon name="check-circle" size={32} />
          </div>
          <p className="text-h2 font-bold text-ink-12">Orçamento aprovado!</p>
          <p className="text-ink-7 text-lead">
            Total aprovado: <span className="font-semibold text-ink-12">{fmtBR(total)}</span>
          </p>
          <p className="text-caption text-ink-7">
            Assinado por <span className="font-medium text-ink-9">{assinatura}</span>
            {aprovadoEm && <> em {fmtDateBR(aprovadoEm, 'datetime')}</>}. A oficina
            foi notificada.
          </p>
        </div>
      </div>
    )
  }

  // Already responded (approved earlier, or the OS has since progressed) —
  // read-only, never re-show the approval form.
  if (data.status === 'cancelada') {
    return (
      <div className="space-y-6">
        <WorkshopHeader data={data} />
        <div className="text-center py-12 space-y-3">
          <div className="mx-auto w-16 h-16 rounded-full bg-surface-2 flex items-center justify-center text-ink-6">
            <Icon name="x-circle" size={32} />
          </div>
          <p className="text-h3 font-bold text-ink-12">Orçamento cancelado</p>
          <p className="text-body text-ink-7">
            Este orçamento foi cancelado pela oficina. Fale com a oficina para
            mais informações.
          </p>
        </div>
      </div>
    )
  }
  if (data.status !== 'aguardando_aprovacao') {
    return (
      <div className="space-y-6">
        <WorkshopHeader data={data} />
        <div className="text-center py-10 space-y-3">
          <div className="mx-auto w-16 h-16 rounded-full bg-green-soft flex items-center justify-center text-green">
            <Icon name="check-circle" size={32} />
          </div>
          <p className="text-h3 font-bold text-ink-12">Orçamento já aprovado</p>
          <p className="text-body text-ink-7">
            Este orçamento (OS {data.numero}) já foi aprovado e a oficina está
            cuidando do serviço.
          </p>
          <p className="text-lead font-semibold text-ink-12 pt-1">
            Total: {fmtBR(data.total)}
          </p>
        </div>
      </div>
    )
  }

  const canSubmit = !!assinatura.trim() && consent && status !== 'submitting'

  return (
    <div className="space-y-4">
      <WorkshopHeader data={data} />

      {/* Header */}
      <div className="bg-surface rounded-mk-lg shadow-mk-sm border border-line-soft p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-micro font-semibold text-ink-7 uppercase">
              OS {data.numero}
            </p>
            <h1 className="text-h2 font-bold text-ink-12 mt-1">Aprovação de orçamento</h1>
          </div>
          <a
            href={`${(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')}/api/aprovacao/${token}/orcamento.pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1.5 text-caption font-semibold text-ink-9 border border-line rounded-mk-md px-3 py-2 hover:border-ink-7 transition-colors"
          >
            <Icon name="file" size={14} />
            Baixar PDF
          </a>
        </div>
        {data.descricao && (
          <p className="mt-2 text-body text-ink-7 leading-relaxed">{data.descricao}</p>
        )}
      </div>

      {/* Items */}
      {data.itens.length > 0 ? (
        <div className="bg-surface rounded-mk-lg shadow-mk-sm border border-line-soft overflow-hidden">
          <p className="px-5 pt-4 pb-2 text-micro font-semibold text-ink-7 uppercase">
            Itens do orçamento
          </p>
          <div className="divide-y divide-line-soft">
            {data.itens.map((item) => (
              <label
                key={item.id}
                className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-bg transition-colors"
              >
                <input
                  type="checkbox"
                  checked={selected.has(item.id)}
                  onChange={() => toggle(item.id)}
                  className="h-5 w-5 rounded flex-shrink-0 cursor-pointer accent-green"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-body font-medium text-ink-12 truncate">{item.descricao}</p>
                  <p className="text-caption text-ink-7 mt-0.5">
                    {item.tipo === 'mao_obra' ? 'Mão de obra' : 'Peça'} · Qtd {Number(item.quantidade)}
                  </p>
                </div>
                <span className="text-body font-semibold text-ink-9 flex-shrink-0">
                  {fmtBR(item.valor_total)}
                </span>
              </label>
            ))}
          </div>
          <div className="px-5 py-4 bg-bg flex items-center justify-between">
            <span className="text-body font-medium text-ink-7">Total selecionado</span>
            <span className="text-h3 font-bold text-ink-12">{fmtBR(total)}</span>
          </div>
        </div>
      ) : (
        <div className="bg-surface rounded-mk-lg shadow-mk-sm border border-line-soft p-5 flex items-center justify-between">
          <span className="text-body text-ink-7">Total do orçamento</span>
          <span className="text-h3 font-bold text-ink-12">{fmtBR(data.total)}</span>
        </div>
      )}

      {/* Signature + consent + Submit */}
      <div className="bg-surface rounded-mk-lg shadow-mk-sm border border-line-soft p-5 space-y-4">
        <FormField
          label="Seu nome completo"
          hint="Serve como assinatura digital para aprovação deste orçamento."
        >
          <input
            type="text"
            placeholder="Ex: Maria da Silva"
            autoComplete="name"
            value={assinatura}
            onChange={(e) => setAssinatura(e.target.value)}
            className="input"
          />
        </FormField>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="h-5 w-5 rounded mt-0.5 flex-shrink-0 cursor-pointer accent-green"
          />
          <span className="text-caption text-ink-9 leading-relaxed">
            Li e concordo com os itens selecionados deste orçamento e autorizo a
            oficina a executar o serviço.
          </span>
        </label>

        {status === 'error' && <FormAlert tone="danger">{errorMsg}</FormAlert>}

        <Button
          variant="success"
          size="lg"
          block
          onClick={submit}
          disabled={!canSubmit}
          loading={status === 'submitting'}
        >
          {status === 'submitting' ? 'Enviando…' : 'Aprovar orçamento'}
        </Button>

        <TrustFooter data={data} />
      </div>
    </div>
  )
}
