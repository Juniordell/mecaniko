'use client'

import { useEffect, useState } from 'react'
import {
  getCotacao,
  pedirPeca,
  getFornecedores,
  getIntegrationsStatus,
  type PedirPecaResponse,
} from '@/lib/api'
import { fmtBR } from '@/components/primitives/Design'
import { Spinner } from '@/components/primitives/Spinner'
import { useToast } from '@/components/primitives/Toast'
import { Modal } from '@/components/primitives/Modal'
import { Button } from '@/components/primitives/Button'
import { FormField } from '@/components/primitives/FormField'
import { PhoneInput } from '@/components/primitives/MaskedInputs'
import type { CotacaoResult, Fornecedor } from '@/lib/types'

interface Props {
  osId: string
  onAdicionarItem: (item: {
    tipo: string
    descricao: string
    quantidade: number
    valor_unitario: string
  }) => void
}

export function CotacaoPanel({ osId, onAdicionarItem }: Props) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<CotacaoResult[]>([])
  const [error, setError] = useState<string | null>(null)
  const [pedidoTarget, setPedidoTarget] = useState<CotacaoResult | null>(null)
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [pedidoStatus, setPedidoStatus] = useState<Record<string, PedirPecaResponse>>({})
  // When this is false the backend is returning 3 hardcoded MecanizouStub
  // rows instead of real prices — caused by missing ANTHROPIC_API_KEY.
  // Surfacing it in-panel so admins notice without reading logs.
  const [cotacaoLive, setCotacaoLive] = useState<boolean | null>(null)

  useEffect(() => {
    if (!open) return
    if (fornecedores.length === 0) {
      getFornecedores(true).then(setFornecedores).catch(() => {
        // best-effort: empty fornecedor list still lets the user click "Pedir"
      })
    }
    if (cotacaoLive === null) {
      getIntegrationsStatus()
        .then((s) => setCotacaoLive(s.cotacao.connected))
        .catch(() => {
          // best-effort: leaving null hides the banner rather than lying
        })
    }
  }, [open, fornecedores.length, cotacaoLive])

  const handleSearch = async () => {
    if (!query.trim()) return
    setLoading(true)
    setError(null)
    setResults([])
    try {
      const response = await getCotacao(osId, query)
      setResults(response.results)
      if (response.results.length === 0) setError('Nenhum resultado. Tente outro termo.')
    } catch {
      setError('Erro ao cotar. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-body font-medium text-blue hover:text-blue-deep transition-colors flex items-center gap-1.5"
      >
        + Cotar peça em fornecedor
      </button>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-body text-ink-7">Busca em sites brasileiros via IA. Demora 5-15s.</p>
        <button
          onClick={() => { setOpen(false); setResults([]); setQuery(''); setError(null) }}
          className="text-caption text-ink-7 hover:text-ink-12 transition-colors"
        >
          Fechar
        </button>
      </div>

      {cotacaoLive === false && (
        <div
          className="flex items-start gap-2 p-2.5 bg-orange-soft border border-orange/20 rounded-md"
          role="status"
          aria-live="polite"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="text-orange mt-0.5 shrink-0">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <div className="text-micro text-orange leading-tight">
            <span className="font-semibold">Modo demonstração:</span>{' '}
            os resultados são fictícios. Configure <code className="font-mono">ANTHROPIC_API_KEY</code> no servidor para ativar a busca real.
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          className="input flex-1 h-control-lg"
          placeholder="Ex: filtro de óleo, pastilha de freio dianteira"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button
          onClick={handleSearch}
          disabled={loading}
          className="h-control-lg px-4 bg-ink-11 text-white text-body font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50"
        >
          {loading ? <Spinner size="sm" /> : 'Cotar'}
        </button>
      </div>

      {error && <p className="text-caption text-red">{error}</p>}

      {results.length > 0 && (
        <ul className="space-y-2">
          {results.map((result, idx) => {
            const key = `${result.supplier_name}-${result.part_number}-${idx}`
            const status = pedidoStatus[key]
            return (
              <li
                key={key}
                data-testid="cotacao-result-row"
                className="rounded-mk-lg bg-surface-2 border border-line-soft px-4 py-3 text-body space-y-1.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-ink-12 font-medium truncate">{result.part_description}</p>
                    <p className="text-ink-7 text-caption">{result.supplier_name}</p>
                  </div>
                  <p className="font-mono font-semibold text-ink-12 shrink-0">
                    {fmtBR(result.price)}
                  </p>
                </div>

                {status ? (
                  <PedidoStatusRow status={status} />
                ) : (
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() =>
                        onAdicionarItem({
                          tipo: 'peca',
                          descricao: result.part_description,
                          quantidade: 1,
                          valor_unitario: result.price,
                        })
                      }
                      className="text-caption rounded-mk-md border border-line bg-surface px-3 py-1.5 text-ink-12 hover:border-ink-12 transition-colors"
                    >
                      Adicionar ao orçamento
                    </button>
                    <button
                      onClick={() => setPedidoTarget(result)}
                      className="text-caption rounded-mk-md bg-ink-11 text-white px-3 py-1.5 hover:bg-ink-12 transition-colors"
                    >
                      Pedir
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {pedidoTarget && (
        <PedirModal
          osId={osId}
          target={pedidoTarget}
          fornecedores={fornecedores}
          onClose={() => setPedidoTarget(null)}
          onSuccess={(response) => {
            const key = `${pedidoTarget.supplier_name}-${pedidoTarget.part_number}-${results.indexOf(pedidoTarget)}`
            setPedidoStatus((prev) => ({ ...prev, [key]: response }))
            setPedidoTarget(null)
            if (response.status === 'enviado_whatsapp') {
              toast.success('Pedido enviado por WhatsApp', `Para ${response.fornecedor_whatsapp ?? 'fornecedor'}`)
            } else {
              toast.success('Pedido criado', 'Envio manual — copie o texto na lista de pedidos')
            }
          }}
        />
      )}
    </div>
  )
}

function PedidoStatusRow({ status }: { status: PedirPecaResponse }) {
  if (status.status === 'enviado_whatsapp') {
    return (
      <p className="text-caption text-green flex items-center gap-1.5 pt-1">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Pedido enviado via WhatsApp para {status.fornecedor_whatsapp}
      </p>
    )
  }
  if (status.wa_link) {
    return (
      <a
        href={status.wa_link}
        target="_blank"
        rel="noopener noreferrer"
        className="text-caption text-blue underline pt-1 inline-flex items-center gap-1.5"
      >
        Abrir WhatsApp pra enviar manualmente →
      </a>
    )
  }
  return <p className="text-caption text-ink-7 pt-1">Pedido registrado. Envie pro fornecedor manualmente.</p>
}

function PedirModal({
  osId,
  target,
  fornecedores,
  onClose,
  onSuccess,
}: {
  osId: string
  target: CotacaoResult
  fornecedores: Fornecedor[]
  onClose: () => void
  onSuccess: (r: PedirPecaResponse) => void
}) {
  const matchedFornecedor = fornecedores.find(
    (f) => f.nome.toLowerCase() === target.supplier_name.toLowerCase(),
  )
  const [fornecedorId, setFornecedorId] = useState<string | null>(matchedFornecedor?.id ?? null)
  const [whatsapp, setWhatsapp] = useState(matchedFornecedor?.whatsapp ?? '')
  const [salvar, setSalvar] = useState(!matchedFornecedor)
  const [quantidade, setQuantidade] = useState('1')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setSending(true)
    setError(null)
    try {
      const response = await pedirPeca(osId, {
        part_number: target.part_number,
        supplier_name: target.supplier_name,
        part_description: target.part_description,
        price: target.price,
        quantidade: Number(quantidade) || 1,
        fornecedor_id: fornecedorId,
        fornecedor_whatsapp: whatsapp || null,
        salvar_fornecedor: salvar && !fornecedorId,
      })
      onSuccess(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Pedir peça"
      subtitle={`${target.supplier_name} · ${fmtBR(target.price)}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={sending}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={sending}>
            {sending ? 'Enviando…' : 'Enviar pedido'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="bg-surface-2 rounded-mk-md p-3 text-body text-ink-9">
          {target.part_description}
        </div>

        <FormField label="Quantidade">
          <input
            type="number"
            inputMode="numeric"
            min="1"
            className="input w-24"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
          />
        </FormField>

        {fornecedores.length > 0 && (
          <FormField label="Fornecedor cadastrado">
            <select
              className="select"
              value={fornecedorId ?? ''}
              onChange={(e) => {
                const id = e.target.value || null
                setFornecedorId(id)
                if (id) {
                  const f = fornecedores.find((x) => x.id === id)
                  setWhatsapp(f?.whatsapp ?? '')
                  setSalvar(false)
                }
              }}
            >
              <option value="">— Não cadastrado —</option>
              {fornecedores.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}{f.whatsapp ? ` · ${f.whatsapp}` : ''}
                </option>
              ))}
            </select>
          </FormField>
        )}

        <FormField
          label="WhatsApp do fornecedor"
          hint={!whatsapp ? 'Sem WhatsApp, o pedido só fica registrado.' : undefined}
        >
          <PhoneInput
            value={whatsapp}
            onChange={setWhatsapp}
            disabled={!!fornecedorId}
          />
        </FormField>

        {!fornecedorId && whatsapp && (
          <label className="flex items-center gap-2 text-caption text-ink-9 cursor-pointer">
            <input
              type="checkbox"
              checked={salvar}
              onChange={(e) => setSalvar(e.target.checked)}
            />
            Salvar {target.supplier_name} pra próxima vez
          </label>
        )}

        {error && (
          <p className="text-caption text-red" role="alert" aria-live="polite">
            {error}
          </p>
        )}
      </div>
    </Modal>
  )
}
