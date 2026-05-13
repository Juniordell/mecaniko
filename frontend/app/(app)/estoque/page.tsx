'use client'

import { useState } from 'react'
import {
  criarPeca,
  atualizarPeca,
  movimentoEstoque,
  deletarPeca,
} from '@/lib/api'
import { useEstoque, mutateEstoque } from '@/lib/cache'
import { SkeletonList } from '@/components/primitives/Skeleton'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { fmtBR, Icon } from '@/components/primitives/Design'
import { useConfirm } from '@/components/primitives/Confirm'
import type { Peca, PecaCategoria } from '@/lib/types'

const CATEGORIA_LABELS: Record<PecaCategoria, string> = {
  filtro: 'Filtro',
  freio: 'Freio',
  motor: 'Motor',
  suspensao: 'Suspensão',
  eletrica: 'Elétrica',
  fluido: 'Fluido',
  embreagem: 'Embreagem',
  arrefecimento: 'Arrefecimento',
  rodas: 'Rodas',
  outros: 'Outros',
}

export default function EstoquePage() {
  const confirm = useConfirm()
  const [apenasBaixo, setApenasBaixo] = useState(false)
  const [categoria, setCategoria] = useState<PecaCategoria | ''>('')
  const { data: pecas = [], isLoading } = useEstoque({
    apenasAtivos: true,
    apenasBaixo,
    categoria: categoria || undefined,
  })
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Peca | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const totalCusto = pecas.reduce(
    (s, p) => s + Number(p.valor_compra ?? 0) * p.quantidade,
    0,
  )
  const totalVenda = pecas.reduce(
    (s, p) => s + Number(p.valor_venda ?? 0) * p.quantidade,
    0,
  )
  const baixoCount = pecas.filter((p) => p.estoque_baixo).length

  const adjust = async (peca: Peca, delta: number) => {
    setBusyId(peca.id)
    try {
      await movimentoEstoque(peca.id, delta)
      void mutateEstoque()
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (peca: Peca) => {
    const ok = await confirm({
      title: 'Apagar peça',
      message: `Remover "${peca.descricao}" do estoque? O histórico de movimentações continua salvo, mas a peça não aparecerá mais na lista.`,
      confirmLabel: 'Apagar',
      variant: 'danger',
    })
    if (!ok) return
    setBusyId(peca.id)
    try {
      await deletarPeca(peca.id)
      void mutateEstoque()
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Estoque</h1>
          <p className="page-sub">
            {pecas.length} {pecas.length === 1 ? 'peça' : 'peças'}
            {baixoCount > 0 && (
              <span style={{ color: 'var(--orange)', marginLeft: 8, fontWeight: 600 }}>
                · {baixoCount} em baixa
              </span>
            )}
            {totalCusto > 0 && ` · ${fmtBR(totalCusto)} de custo`}
            {totalVenda > 0 && ` · ${fmtBR(totalVenda)} a preço de venda`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => { setEditing(null); setShowForm(true) }}
          className="btn btn--primary btn--sm"
        >
          {Icon.plus(12)} Nova peça
        </button>
      </div>

      {/* Filtros */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setApenasBaixo((v) => !v)}
          className={'chip' + (apenasBaixo ? ' chip--filter' : '')}
        >
          {apenasBaixo ? '✓ ' : ''}Estoque baixo
          {apenasBaixo && <span className="chip__x">×</span>}
        </button>
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value as PecaCategoria | '')}
          className="chip"
          style={{ paddingRight: 24, height: 28 }}
        >
          <option value="">Todas categorias</option>
          {Object.entries(CATEGORIA_LABELS).map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
      </div>

      {error && <p className="text-body text-red mb-4" role="alert" aria-live="polite">Erro: {error}</p>}

      {showForm && (
        <PecaForm
          editing={editing}
          onCancel={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => {
            void mutateEstoque()
            setShowForm(false)
            setEditing(null)
          }}
        />
      )}

      {isLoading && <SkeletonList rows={5} cols={5} />}

      {!isLoading && pecas.length === 0 && !showForm && (
        apenasBaixo ? (
          <EmptyState
            icon={EmptyIcon.filter}
            title="Tudo abastecido"
            description="Nenhuma peça está abaixo do estoque mínimo neste momento."
            action={
              <button
                type="button"
                onClick={() => setApenasBaixo(false)}
                className="btn btn--ghost btn--sm"
              >
                Ver todas as peças
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={EmptyIcon.box}
            title="Comece a controlar seu estoque"
            description="Cadastre filtros, óleos, freios e peças que você usa todo dia. A gente avisa quando o estoque ficar baixo."
            action={
              <button
                type="button"
                onClick={() => { setEditing(null); setShowForm(true) }}
                className="btn btn--primary btn--sm"
              >
                {Icon.plus(12)} Cadastrar primeira peça
              </button>
            }
          />
        )
      )}

      {!isLoading && pecas.length > 0 && (
        <>
          {/* Desktop ≥ md: dense table */}
          <div className="list hidden md:block">
            <div
              className="list__row list__row--head"
              style={{ gridTemplateColumns: '1fr 110px 90px 110px 110px 140px' }}
            >
              <span>Descrição · SKU · marca</span>
              <span>Categoria</span>
              <span style={{ textAlign: 'center' }}>Qtd</span>
              <span style={{ textAlign: 'right' }}>Custo</span>
              <span style={{ textAlign: 'right' }}>Venda</span>
              <span style={{ textAlign: 'right' }}>Ações</span>
            </div>
            {pecas.map((p) => (
              <div
                key={p.id}
                className="list__row"
                style={{ gridTemplateColumns: '1fr 110px 90px 110px 110px 140px' }}
              >
                <span>
                  <div className="text-body font-semibold text-ink-12">
                    {p.descricao}
                  </div>
                  <div className="text-micro text-ink-7">
                    {p.sku && <span className="num">{p.sku}</span>}
                    {p.sku && p.marca && ' · '}
                    {p.marca}
                  </div>
                </span>
                <span>
                  {p.categoria ? (
                    <span className="tag tag--mute">
                      {CATEGORIA_LABELS[p.categoria as PecaCategoria] ?? p.categoria}
                    </span>
                  ) : (
                    <span className="text-micro text-ink-7">—</span>
                  )}
                </span>
                <span style={{ textAlign: 'center' }}>
                  <span
                    className={
                      'num text-section font-bold ' +
                      (p.estoque_baixo ? 'text-orange' : 'text-ink-12')
                    }
                  >
                    {p.quantidade}
                  </span>
                  {p.quantidade_minima > 0 && (
                    <span className="num text-meta text-ink-7 ml-1">
                      /{p.quantidade_minima}
                    </span>
                  )}
                </span>
                <span className="num text-caption text-ink-9 text-right">
                  {p.valor_compra ? fmtBR(Number(p.valor_compra)) : '—'}
                </span>
                <span className="num text-caption font-semibold text-ink-12 text-right">
                  {p.valor_venda ? fmtBR(Number(p.valor_venda)) : '—'}
                </span>
                <span className="flex gap-1 justify-end">
                  <button
                    onClick={() => adjust(p, -1)}
                    disabled={busyId === p.id || p.quantidade === 0}
                    className="h-control-sm w-7 text-caption font-semibold border border-line bg-surface text-ink-7 rounded-mk-md hover:border-ink-12 hover:text-ink-12 transition-colors disabled:opacity-40"
                    title="Diminuir"
                  >
                    −
                  </button>
                  <button
                    onClick={() => adjust(p, 1)}
                    disabled={busyId === p.id}
                    className="h-control-sm w-7 text-caption font-semibold border border-line bg-surface text-ink-7 rounded-mk-md hover:border-ink-12 hover:text-ink-12 transition-colors disabled:opacity-40"
                    title="Adicionar"
                  >
                    +
                  </button>
                  <button
                    onClick={() => { setEditing(p); setShowForm(true) }}
                    className="h-control-sm px-2 text-micro text-ink-7 rounded-mk-md hover:bg-surface-2 hover:text-ink-12 border border-transparent hover:border-line transition-colors"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => handleDelete(p)}
                    disabled={busyId === p.id}
                    aria-label="Apagar"
                    className="h-control-sm w-7 text-ink-7 rounded-mk-md hover:bg-red-soft hover:text-red border border-transparent hover:border-red-deep/20 transition-all flex items-center justify-center disabled:opacity-50"
                  >
                    ×
                  </button>
                </span>
              </div>
            ))}
          </div>

          {/* Mobile < md: stacked cards (touch-friendly +/− buttons) */}
          <div className="md:hidden flex flex-col gap-2.5">
            {pecas.map((p) => (
              <div
                key={p.id}
                className="bg-surface border border-line rounded-mk-lg p-3"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-body font-semibold text-ink-12 truncate">
                      {p.descricao}
                    </div>
                    <div className="text-micro text-ink-7 truncate">
                      {p.sku && <span className="num">{p.sku}</span>}
                      {p.sku && p.marca && ' · '}
                      {p.marca}
                      {p.categoria && (p.sku || p.marca) && ' · '}
                      {p.categoria
                        ? CATEGORIA_LABELS[p.categoria as PecaCategoria] ?? p.categoria
                        : null}
                    </div>
                  </div>
                  <button
                    onClick={() => { setEditing(p); setShowForm(true) }}
                    className="text-micro text-ink-7 hover:text-ink-12 px-1"
                    aria-label="Editar"
                  >
                    Editar
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-line-soft">
                  {/* Qty + adjust — biggest tap target */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => adjust(p, -1)}
                      disabled={busyId === p.id || p.quantidade === 0}
                      className="h-control-touch w-control-touch text-h2 font-semibold border border-line bg-surface text-ink-9 rounded-mk-md hover:border-ink-12 disabled:opacity-40"
                      aria-label="Diminuir 1"
                    >
                      −
                    </button>
                    <div className="text-center min-w-[44px]">
                      <div
                        className={
                          'num text-h3 font-bold ' +
                          (p.estoque_baixo ? 'text-orange' : 'text-ink-12')
                        }
                      >
                        {p.quantidade}
                      </div>
                      {p.quantidade_minima > 0 && (
                        <div className="num text-meta text-ink-7 leading-none">
                          /{p.quantidade_minima}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => adjust(p, 1)}
                      disabled={busyId === p.id}
                      className="h-control-touch w-control-touch text-h2 font-semibold border border-line bg-surface text-ink-9 rounded-mk-md hover:border-ink-12 disabled:opacity-40"
                      aria-label="Adicionar 1"
                    >
                      +
                    </button>
                  </div>

                  {/* Pricing — right-aligned */}
                  <div className="flex-1 text-right">
                    {p.valor_venda ? (
                      <div className="num text-body font-bold text-ink-12">
                        {fmtBR(Number(p.valor_venda))}
                      </div>
                    ) : (
                      <div className="text-micro text-ink-7">sem venda</div>
                    )}
                    {p.valor_compra && (
                      <div className="num text-meta text-ink-7">
                        custo {fmtBR(Number(p.valor_compra))}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleDelete(p)}
                    disabled={busyId === p.id}
                    aria-label={`Apagar ${p.descricao}`}
                    className="h-control-touch w-control-touch text-ink-7 rounded-mk-md hover:bg-red-soft hover:text-red disabled:opacity-50 flex items-center justify-center text-h2"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function PecaForm({
  editing,
  onCancel,
  onSaved,
}: {
  editing: Peca | null
  onCancel: () => void
  onSaved: () => void
}) {
  const isEdit = editing !== null
  const [descricao, setDescricao] = useState(editing?.descricao ?? '')
  const [sku, setSku] = useState(editing?.sku ?? '')
  const [marca, setMarca] = useState(editing?.marca ?? '')
  const [categoria, setCategoria] = useState<PecaCategoria | ''>(
    (editing?.categoria as PecaCategoria | null) ?? '',
  )
  const [quantidade, setQuantidade] = useState(String(editing?.quantidade ?? 0))
  const [quantidadeMinima, setQuantidadeMinima] = useState(
    String(editing?.quantidade_minima ?? 0),
  )
  const [valorCompra, setValorCompra] = useState(editing?.valor_compra ?? '')
  const [valorVenda, setValorVenda] = useState(editing?.valor_venda ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!descricao.trim()) {
      setError('Descrição obrigatória.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const payload = {
        descricao: descricao.trim(),
        sku: sku.trim() || null,
        marca: marca.trim() || null,
        categoria: (categoria || null) as PecaCategoria | null,
        quantidade_minima: Number(quantidadeMinima) || 0,
        valor_compra: valorCompra ? Number(valorCompra) : null,
        valor_venda: valorVenda ? Number(valorVenda) : null,
      }
      if (isEdit && editing) {
        await atualizarPeca(editing.id, payload)
      } else {
        await criarPeca({
          ...payload,
          quantidade: Number(quantidade) || 0,
        })
      }
      onSaved()
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className="bg-surface border border-line rounded-lg p-4 mb-4 space-y-3"
    >
      <p className="text-micro font-semibold text-ink-7 uppercase tracking-widest">
        {isEdit ? 'Editar peça' : 'Nova peça'}
      </p>
      <div className="grid grid-cols-1 md:grid-cols-[2fr_120px_140px_120px] gap-3">
        <input
          autoFocus
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Descrição (ex: Filtro de óleo)"
          className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
          required
        />
        <input
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          placeholder="SKU"
          className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 font-mono uppercase focus:outline-none focus:border-ink-12"
        />
        <input
          value={marca}
          onChange={(e) => setMarca(e.target.value)}
          placeholder="Marca (Bosch, MANN…)"
          className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
        />
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value as PecaCategoria | '')}
          className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
        >
          <option value="">Categoria</option>
          {Object.entries(CATEGORIA_LABELS).map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {!isEdit && (
          <div className="flex flex-col gap-1">
            <label className="text-micro text-ink-7">Estoque inicial</label>
            <input
              type="number"
              min="0"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              className="h-control-lg px-2.5 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
            />
          </div>
        )}
        <div className="flex flex-col gap-1">
          <label className="text-micro text-ink-7">Mínimo (alerta)</label>
          <input
            type="number"
            min="0"
            value={quantidadeMinima}
            onChange={(e) => setQuantidadeMinima(e.target.value)}
            className="h-control-lg px-2.5 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-micro text-ink-7">Valor de compra (R$)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={valorCompra ?? ''}
            onChange={(e) => setValorCompra(e.target.value)}
            placeholder="0,00"
            className="h-control-lg px-2.5 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-micro text-ink-7">Valor de venda (R$)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={valorVenda ?? ''}
            onChange={(e) => setValorVenda(e.target.value)}
            placeholder="0,00"
            className="h-control-lg px-2.5 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
          />
        </div>
      </div>
      {error && <p className="text-caption text-red" role="alert" aria-live="polite">{error}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-control-lg px-4 border border-line bg-surface text-body font-medium text-ink-12 rounded-md hover:border-ink-12 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-control-lg px-4 bg-ink-12 text-white text-body font-semibold rounded-md hover:bg-ink-12 transition-colors disabled:opacity-50"
        >
          {saving ? 'Salvando…' : isEdit ? 'Salvar' : 'Adicionar'}
        </button>
      </div>
    </form>
  )
}
