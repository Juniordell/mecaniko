'use client'

import { useState } from 'react'
import type { AprovacaoView as AprovacaoData } from '@/lib/types'
import { submitAprovacao } from '@/lib/api'

interface Props {
  token: string
  data: AprovacaoData
}

const fmtBRL = (v: number | string) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v))

export function AprovacaoView({ token, data }: Props) {
  const [selected, setSelected] = useState<Set<string>>(
    new Set(data.itens.map((i) => i.id)),
  )
  const [assinatura, setAssinatura] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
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
    if (!assinatura.trim()) return
    setStatus('submitting')
    try {
      await submitAprovacao(token, {
        itens_aprovados: Array.from(selected),
        assinatura_digital: assinatura,
      })
      setStatus('done')
    } catch (err) {
      setErrorMsg(String(err))
      setStatus('error')
    }
  }

  if (status === 'done') {
    return (
      <div className="text-center py-20 space-y-4">
        <div className="text-6xl">✅</div>
        <p className="text-2xl font-bold text-gray-900">Orçamento aprovado!</p>
        <p className="text-gray-500 text-base">
          Total aprovado: <span className="font-semibold text-gray-700">{fmtBRL(total)}</span>
        </p>
        <p className="text-sm text-gray-400 pt-2">Sua assinatura digital foi registrada.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
              OS {data.numero}
            </p>
            <h1 className="text-xl font-bold text-gray-900 mt-1">Aprovação de orçamento</h1>
          </div>
          <a
            href={`${(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')}/api/aprovacao/${token}/orcamento.pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 border border-gray-200 rounded-lg px-3 py-2 hover:border-gray-400 transition-colors"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            Baixar PDF
          </a>
        </div>
        {data.descricao && (
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">{data.descricao}</p>
        )}
      </div>

      {/* Items */}
      {data.itens.length > 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <p className="px-5 pt-4 pb-2 text-xs font-semibold text-gray-400 uppercase tracking-widest">
            Itens do orçamento
          </p>
          <div className="divide-y divide-gray-50">
            {data.itens.map((item) => (
              <label
                key={item.id}
                className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={selected.has(item.id)}
                  onChange={() => toggle(item.id)}
                  className="h-5 w-5 rounded accent-green-500 flex-shrink-0 cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{item.descricao}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {item.tipo === 'mao_obra' ? 'Mão de obra' : 'Peça'} · Qtd {Number(item.quantidade)}
                  </p>
                </div>
                <span className="text-sm font-semibold text-gray-700 flex-shrink-0">
                  {fmtBRL(item.valor_total)}
                </span>
              </label>
            ))}
          </div>
          <div className="px-5 py-4 bg-gray-50 flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Total selecionado</span>
            <span className="text-lg font-bold text-gray-900">{fmtBRL(total)}</span>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex items-center justify-between">
          <span className="text-sm text-gray-600">Total do orçamento</span>
          <span className="text-lg font-bold text-gray-900">{fmtBRL(data.total)}</span>
        </div>
      )}

      {/* Signature + Submit */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-1">
            Seu nome completo
          </label>
          <p className="text-xs text-gray-400 mb-3">
            Serve como assinatura digital para aprovação deste orçamento.
          </p>
          <input
            type="text"
            placeholder="Ex: Maria da Silva"
            value={assinatura}
            onChange={(e) => setAssinatura(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-100 transition-colors"
          />
        </div>

        {status === 'error' && (
          <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{errorMsg}</p>
        )}

        <button
          onClick={submit}
          disabled={!assinatura.trim() || status === 'submitting'}
          className="w-full rounded-xl bg-green-500 text-white font-bold py-4 text-base hover:bg-green-600 active:bg-green-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {status === 'submitting' ? 'Enviando…' : 'Aprovar orçamento'}
        </button>
      </div>
    </div>
  )
}
