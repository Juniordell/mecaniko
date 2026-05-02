'use client'

import { useState } from 'react'
import type { AprovacaoView as AprovacaoData, ItemOS } from '@/lib/types'
import { submitAprovacao } from '@/lib/api'
import { Button } from '@/components/primitives/Button'
import { Input } from '@/components/primitives/Input'

interface Props {
  token: string
  data: AprovacaoData & { itens?: ItemOS[] }
}

export function AprovacaoView({ token, data }: Props) {
  const [selected, setSelected] = useState<Set<string>>(
    new Set((data.itens ?? []).map((i) => i.id)),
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

  const total = (data.itens ?? [])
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
      <div className="text-center py-12 space-y-2">
        <p className="text-2xl">✅</p>
        <p className="text-lg font-semibold text-green-400">Orçamento aprovado!</p>
        <p className="text-sm text-gray-400">
          Total aprovado: R$ {total.toFixed(2).replace('.', ',')}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-wide">OS {data.numero}</p>
        <h1 className="text-xl font-semibold text-white mt-1">Aprovação de orçamento</h1>
        {data.descricao && <p className="mt-2 text-sm text-gray-300">{data.descricao}</p>}
      </div>

      {(data.itens ?? []).length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Itens</p>
          {(data.itens ?? []).map((item) => (
            <label
              key={item.id}
              className="flex items-center gap-3 bg-gray-900 rounded p-3 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selected.has(item.id)}
                onChange={() => toggle(item.id)}
                className="accent-green-500"
              />
              <span className="flex-1 text-sm text-gray-200">{item.descricao}</span>
              <span className="text-sm text-gray-400">
                R$ {Number(item.valor_total).toFixed(2).replace('.', ',')}
              </span>
            </label>
          ))}
          <p className="text-right text-sm font-medium text-gray-200">
            Total selecionado: R$ {total.toFixed(2).replace('.', ',')}
          </p>
        </div>
      )}

      <div className="space-y-2">
        <label className="text-xs text-gray-500 uppercase tracking-wide">
          Seu nome completo (assinatura digital)
        </label>
        <Input
          placeholder="Nome Completo"
          value={assinatura}
          onChange={(e) => setAssinatura(e.target.value)}
        />
      </div>

      {status === 'error' && <p className="text-sm text-red-400">{errorMsg}</p>}

      <Button
        onClick={submit}
        disabled={!assinatura.trim() || status === 'submitting'}
        className="w-full"
      >
        {status === 'submitting' ? 'Enviando…' : 'Aprovar orçamento'}
      </Button>
    </div>
  )
}
