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
import { Toolbar } from '@/components/primitives/Layout'
import { FieldGrid, FormAlert } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { Button } from '@/components/primitives/Button'
import { StockAdjuster } from '@/components/estoque/StockAdjuster'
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
              <span className="text-orange ml-2 font-semibold">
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
      <Toolbar>
        <button
          type="button"
          onClick={() => setApenasBaixo((v) => !v)}
          className={'chip' + (apenasBaixo ? ' chip--filter' : '')}
          aria-pressed={apenasBaixo}
        >
          {apenasBaixo ? '✓ ' : ''}Estoque baixo
          {apenasBaixo && <span className="chip__x">×</span>}
        </button>
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value as PecaCategoria | '')}
          className="select max-w-[200px]"
          aria-label="Filtrar por categoria"
        >
          <option value="">Todas categorias</option>
          {Object.entries(CATEGORIA_LABELS).map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
      </Toolbar>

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
              <Button variant="ghost" size="sm" onClick={() => setApenasBaixo(false)}>
                Ver todas as peças
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={EmptyIcon.box}
            title="Comece a controlar seu estoque"
            description="Cadastre filtros, óleos, freios e peças que você usa todo dia. A gente avisa quando o estoque ficar baixo."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => { setEditing(null); setShowForm(true) }}
              >
                {Icon.plus(12)} Cadastrar primeira peça
              </Button>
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
              <span className="text-center">Qtd</span>
              <span className="text-right">Custo</span>
              <span className="text-right">Venda</span>
              <span className="text-right">Ações</span>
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
                <span className="text-center">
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
                  <StockAdjuster
                    quantidade={p.quantidade}
                    minima={p.quantidade_minima}
                    baixo={p.estoque_baixo}
                    busy={busyId === p.id}
                    onDec={() => adjust(p, -1)}
                    onInc={() => adjust(p, 1)}
                    size="sm"
                  />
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
                  <StockAdjuster
                    quantidade={p.quantidade}
                    minima={p.quantidade_minima}
                    baixo={p.estoque_baixo}
                    busy={busyId === p.id}
                    onDec={() => adjust(p, -1)}
                    onInc={() => adjust(p, 1)}
                    size="touch"
                  />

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
    <form onSubmit={submit} className="card p-4 mb-4 space-y-3">
      <p className="text-micro font-semibold text-ink-7 uppercase tracking-widest">
        {isEdit ? 'Editar peça' : 'Nova peça'}
      </p>

      <FormField label="Descrição">
        <input
          autoFocus
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Descrição (ex: Filtro de óleo)"
          className="input"
          required
        />
      </FormField>

      <FieldGrid cols={3}>
        <FormField label="SKU" optional>
          <input
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="SKU"
            className="input font-mono uppercase"
          />
        </FormField>
        <FormField label="Marca" optional>
          <input
            value={marca}
            onChange={(e) => setMarca(e.target.value)}
            placeholder="Marca (Bosch, MANN…)"
            className="input"
          />
        </FormField>
        <FormField label="Categoria" optional>
          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value as PecaCategoria | '')}
            className="select"
          >
            <option value="">Categoria</option>
            {Object.entries(CATEGORIA_LABELS).map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
        </FormField>
      </FieldGrid>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4">
        {!isEdit && (
          <FormField label="Estoque inicial">
            <input
              type="number"
              min="0"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              className="input"
            />
          </FormField>
        )}
        <FormField label="Mínimo (alerta)">
          <input
            type="number"
            min="0"
            value={quantidadeMinima}
            onChange={(e) => setQuantidadeMinima(e.target.value)}
            className="input"
          />
        </FormField>
        <FormField label="Valor de compra (R$)">
          <input
            type="number"
            min="0"
            step="0.01"
            value={valorCompra ?? ''}
            onChange={(e) => setValorCompra(e.target.value)}
            placeholder="0,00"
            className="input"
          />
        </FormField>
        <FormField label="Valor de venda (R$)">
          <input
            type="number"
            min="0"
            step="0.01"
            value={valorVenda ?? ''}
            onChange={(e) => setValorVenda(e.target.value)}
            placeholder="0,00"
            className="input"
          />
        </FormField>
      </div>

      {error && <FormAlert tone="error">{error}</FormAlert>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={saving}>
          {saving ? 'Salvando…' : isEdit ? 'Salvar' : 'Adicionar'}
        </Button>
      </div>
    </form>
  )
}
