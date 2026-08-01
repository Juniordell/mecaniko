'use client'

import { useState } from 'react'
import {
  criarPeca,
  atualizarPeca,
  movimentoEstoque,
  deletarPeca,
} from '@/lib/api'
import { useEstoque, mutateEstoque } from '@/lib/cache'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { fmtBR, parseBRMoney } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { CollectionShell } from '@/components/primitives/Collection'
import { Toolbar } from '@/components/primitives/Layout'
import { DataTable, type Column } from '@/components/primitives/DataTable'
import { MetricCard } from '@/components/primitives/MetricCard'
import { Tag } from '@/components/primitives/Tag'
import { Modal } from '@/components/primitives/Modal'
import { FieldGrid, FormAlert } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { MoneyInput } from '@/components/primitives/MaskedInputs'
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

const formatMoneyInput = (value: string | null | undefined) => {
  if (!value) return ''
  const number = Number(value)
  if (!Number.isFinite(number)) return ''
  return number.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function EstoquePage() {
  const confirm = useConfirm()
  const [apenasBaixo, setApenasBaixo] = useState(false)
  const [categoria, setCategoria] = useState<PecaCategoria | ''>('')
  const { data: pecas = [], isLoading, error: loadError, mutate } = useEstoque({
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

  const categoriaTag = (p: Peca) =>
    p.categoria ? (
      <Tag>{CATEGORIA_LABELS[p.categoria as PecaCategoria] ?? p.categoria}</Tag>
    ) : (
      <span className="text-micro text-ink-7">—</span>
    )

  const quantidadeCell = (p: Peca) => (
    <>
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
    </>
  )

  const actionCell = (p: Peca) => (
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
        type="button"
        onClick={() => { setEditing(p); setShowForm(true) }}
        className="h-control-sm px-2 text-micro text-ink-7 rounded-mk-md hover:bg-surface-2 hover:text-ink-12 border border-transparent hover:border-line transition-colors"
      >
        Editar
      </button>
      <button
        type="button"
        onClick={() => handleDelete(p)}
        disabled={busyId === p.id}
        aria-label={`Apagar ${p.descricao}`}
        className="h-control-sm w-7 text-ink-7 rounded-mk-md hover:bg-red-soft hover:text-red border border-transparent hover:border-red-deep/20 transition-all flex items-center justify-center disabled:opacity-50"
      >
        <Icon name="x" size={13} />
      </button>
    </span>
  )

  const columns: Column<Peca>[] = [
    {
      key: 'descricao',
      header: 'Descrição · SKU · marca',
      width: 'minmax(0, 1fr)',
      render: (p) => (
        <span className="min-w-0">
          <span className="block text-body font-semibold text-ink-12 truncate">
            {p.descricao}
          </span>
          <span className="block text-micro text-ink-7 truncate">
            {p.sku && <span className="num">{p.sku}</span>}
            {p.sku && p.marca && ' · '}
            {p.marca}
          </span>
        </span>
      ),
    },
    { key: 'categoria', header: 'Categoria', width: '110px', render: categoriaTag },
    { key: 'quantidade', header: 'Qtd', width: '90px', align: 'center', render: quantidadeCell },
    {
      key: 'custo',
      header: 'Custo',
      width: '110px',
      align: 'right',
      render: (p) => (
        <span className="num text-caption text-ink-9">
          {p.valor_compra ? fmtBR(Number(p.valor_compra)) : '—'}
        </span>
      ),
    },
    {
      key: 'venda',
      header: 'Venda',
      width: '110px',
      align: 'right',
      render: (p) => (
        <span className="num text-caption font-semibold text-ink-12">
          {p.valor_venda ? fmtBR(Number(p.valor_venda)) : '—'}
        </span>
      ),
    },
    { key: 'acoes', header: 'Ações', width: '140px', align: 'right', render: actionCell },
  ]

  const emptyState = apenasBaixo ? (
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
          iconLeft={<Icon name="plus" size={12} />}
        >
          Cadastrar primeira peça
        </Button>
      }
    />
  )

  return (
    <CollectionShell
      title="Estoque"
      subtitle={`${pecas.length} ${pecas.length === 1 ? 'peça' : 'peças'} cadastradas`}
      maxWidth="max-w-6xl"
      actions={
        <Button
          size="sm"
          onClick={() => { setEditing(null); setShowForm(true) }}
          iconLeft={<Icon name="plus" size={12} />}
        >
          Nova peça
        </Button>
      }
      metrics={
        pecas.length > 0 ? (
          <div className="kpi-grid">
            <MetricCard label="Peças" value={pecas.length} />
            <MetricCard
              label="Em baixa"
              value={baixoCount}
              source={baixoCount > 0 ? 'abaixo do mínimo' : 'tudo abastecido'}
            />
            <MetricCard label="Custo total" value={fmtBR(totalCusto)} />
            <MetricCard label="A preço de venda" value={fmtBR(totalVenda)} />
          </div>
        ) : undefined
      }
      toolbar={
        <Toolbar className="mb-4">
          <button
            type="button"
            onClick={() => setApenasBaixo((v) => !v)}
            className={'chip' + (apenasBaixo ? ' chip--filter' : '')}
            aria-pressed={apenasBaixo}
          >
            Estoque baixo
            {apenasBaixo && (
              <span className="chip__x" aria-hidden="true">
                <Icon name="x" size={12} />
              </span>
            )}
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
      }
    >
      {error && (
        <FormAlert tone="danger" className="mb-4">
          {error}
        </FormAlert>
      )}

      <DataTable<Peca>
        columns={columns}
        rows={pecas}
        getRowKey={(p) => p.id}
        loading={isLoading}
        error={loadError ? 'Não foi possível carregar o estoque.' : undefined}
        onRetry={() => mutate()}
        empty={emptyState}
        renderCard={(p) => (
          <div className="bg-surface border border-line rounded-mk-lg p-3">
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
                type="button"
                onClick={() => { setEditing(p); setShowForm(true) }}
                className="min-h-control-touch px-2 text-micro font-medium text-ink-7 hover:text-ink-12 inline-flex items-center"
                aria-label={`Editar ${p.descricao}`}
              >
                Editar
              </button>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-line-soft">
              <StockAdjuster
                quantidade={p.quantidade}
                minima={p.quantidade_minima}
                baixo={p.estoque_baixo}
                busy={busyId === p.id}
                onDec={() => adjust(p, -1)}
                onInc={() => adjust(p, 1)}
                size="touch"
              />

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
                type="button"
                onClick={() => handleDelete(p)}
                disabled={busyId === p.id}
                aria-label={`Apagar ${p.descricao}`}
                className="h-control-touch w-control-touch text-ink-7 rounded-mk-md hover:bg-red-soft hover:text-red disabled:opacity-50 flex items-center justify-center"
              >
                <Icon name="x" size={20} />
              </button>
            </div>
          </div>
        )}
      />

      {showForm && (
        <PecaForm
          key={editing?.id ?? 'new'}
          editing={editing}
          onCancel={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => {
            void mutateEstoque()
            setShowForm(false)
            setEditing(null)
          }}
        />
      )}
    </CollectionShell>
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
  const [valorCompra, setValorCompra] = useState(formatMoneyInput(editing?.valor_compra))
  const [valorVenda, setValorVenda] = useState(formatMoneyInput(editing?.valor_venda))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [descricaoError, setDescricaoError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!descricao.trim()) {
      setDescricaoError('Descrição obrigatória.')
      return
    }
    setDescricaoError(null)
    setSaving(true)
    setError(null)
    try {
      const payload = {
        descricao: descricao.trim(),
        sku: sku.trim() || null,
        marca: marca.trim() || null,
        categoria: (categoria || null) as PecaCategoria | null,
        quantidade_minima: Number(quantidadeMinima) || 0,
        valor_compra: valorCompra ? parseBRMoney(valorCompra) : null,
        valor_venda: valorVenda ? parseBRMoney(valorVenda) : null,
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
    <Modal open onClose={onCancel} title={isEdit ? 'Editar peça' : 'Nova peça'} size="lg">
      <form onSubmit={submit} className="space-y-3">
        <FormField label="Descrição" error={descricaoError}>
          <input
            autoFocus
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Descrição (ex: Filtro de óleo)"
            className="input"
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
                inputMode="numeric"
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
              inputMode="numeric"
              value={quantidadeMinima}
              onChange={(e) => setQuantidadeMinima(e.target.value)}
              className="input"
            />
          </FormField>
          <FormField label="Valor de compra (R$)">
            <MoneyInput value={valorCompra ?? ''} onChange={setValorCompra} />
          </FormField>
          <FormField label="Valor de venda (R$)">
            <MoneyInput value={valorVenda ?? ''} onChange={setValorVenda} />
          </FormField>
        </div>

        {error && <FormAlert tone="danger">{error}</FormAlert>}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {saving ? 'Salvando…' : isEdit ? 'Salvar' : 'Adicionar'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
