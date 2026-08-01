'use client'

import { useState } from 'react'
import { criarDespesa, deletarDespesa } from '@/lib/api'
import { useDashboard, useDespesas, mutateDespesas } from '@/lib/cache'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { fmtBR, fmtBRshort, fmtDateBR, parseBRMoney } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { DataTable, type Column } from '@/components/primitives/DataTable'
import { CollectionShell } from '@/components/primitives/Collection'
import { MetricCard } from '@/components/primitives/MetricCard'
import { Tag } from '@/components/primitives/Tag'
import { Modal } from '@/components/primitives/Modal'
import { FieldGrid, FormAlert } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { MoneyInput } from '@/components/primitives/MaskedInputs'
import { Button } from '@/components/primitives/Button'
import { useConfirm } from '@/components/primitives/Confirm'
import type { Despesa, DespesaCategoria } from '@/lib/types'

const CATEGORIA_LABELS: Record<DespesaCategoria, string> = {
  fornecedor: 'Fornecedor',
  salario: 'Salário',
  aluguel: 'Aluguel',
  energia: 'Energia',
  agua: 'Água',
  internet: 'Internet',
  marketing: 'Marketing',
  manutencao: 'Manutenção',
  outros: 'Outros',
}

const fmtDate = (iso: string) => fmtDateBR(iso, 'medium')

export default function CaixaPage() {
  const { data: despesas = [], isLoading, error: loadError, mutate } = useDespesas(31)
  const { data: dash } = useDashboard()
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const confirm = useConfirm()

  const totalDespesas = despesas.reduce((s, d) => s + Number(d.valor), 0)
  const entradas = dash ? Number(dash.faturamento_mes) : 0
  const liquido = entradas - totalDespesas

  const handleDelete = async (id: string) => {
    const ok = await confirm({
      title: 'Apagar despesa',
      message: 'Essa ação remove o lançamento do caixa e não pode ser desfeita.',
      confirmLabel: 'Apagar',
      variant: 'danger',
    })
    if (!ok) return
    setBusyId(id)
    try {
      await deletarDespesa(id)
      await mutateDespesas()
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    } finally {
      setBusyId(null)
    }
  }

  const categoriaTag = (d: Despesa) =>
    d.categoria ? (
      <Tag>{CATEGORIA_LABELS[d.categoria] ?? d.categoria}</Tag>
    ) : (
      <span className="text-micro text-ink-7">—</span>
    )

  const deleteBtn = (d: Despesa, mobile = false) => (
    <button
      type="button"
      onClick={() => handleDelete(d.id)}
      disabled={busyId === d.id}
      aria-label="Apagar despesa"
      className={
        'text-ink-7 rounded-md hover:bg-red-soft hover:text-red border border-transparent hover:border-red-deep/20 transition-all flex items-center justify-center ml-auto disabled:opacity-50 ' +
        (mobile ? 'h-control-touch w-control-touch' : 'h-control-sm w-7')
      }
    >
      <Icon name="x" size={mobile ? 20 : 14} />
    </button>
  )

  const columns: Column<Despesa>[] = [
    {
      key: 'descricao',
      header: 'Descrição',
      width: '1fr',
      render: (d) => (
        <span className="text-body font-medium text-ink-12">{d.descricao}</span>
      ),
    },
    { key: 'categoria', header: 'Categoria', width: '130px', render: categoriaTag },
    {
      key: 'data',
      header: 'Data',
      width: '100px',
      render: (d) => <span className="text-caption text-ink-9">{fmtDate(d.criado_em)}</span>,
    },
    {
      key: 'valor',
      header: 'Valor',
      width: '110px',
      align: 'right',
      render: (d) => (
        <span className="num text-body font-semibold text-orange">
          − {fmtBRshort(Number(d.valor))}
        </span>
      ),
    },
    { key: 'acoes', header: '', width: '60px', align: 'right', render: (d) => deleteBtn(d) },
  ]

  return (
    <CollectionShell
      title="Caixa do mês"
      subtitle="Entradas das OS pagas menos despesas registradas"
      maxWidth="max-w-6xl"
      actions={
        <Button
          size="sm"
          onClick={() => setShowForm(true)}
          iconLeft={<Icon name="plus" size={12} />}
        >
          Nova despesa
        </Button>
      }
      metrics={
        <div className="kpi-grid">
          <MetricCard
            label="Entradas · mês"
            value={fmtBR(entradas)}
            source="Faturamento das OS pagas"
          />
          <MetricCard
            label="Despesas · mês"
            value={<span className="text-orange">− {fmtBR(totalDespesas)}</span>}
            source={`${despesas.length} lançamento${despesas.length === 1 ? '' : 's'} · últimos 31 dias`}
          />
          <MetricCard
            label="Líquido"
            value={<span className={liquido >= 0 ? 'text-green' : 'text-red'}>{fmtBR(liquido)}</span>}
            delta={{ value: liquido >= 0 ? 'Saldo positivo' : 'Saldo negativo', direction: liquido >= 0 ? 'up' : 'down' }}
            source="Entradas menos despesas"
          />
        </div>
      }
    >
      {error && (
        <FormAlert tone="danger" className="mb-4">
          {error}
        </FormAlert>
      )}

      <DataTable<Despesa>
        columns={columns}
        rows={despesas}
        getRowKey={(d) => d.id}
        loading={isLoading}
        error={loadError ? 'Não foi possível carregar o caixa.' : undefined}
        onRetry={() => mutate()}
        empty={
          <EmptyState
            icon={EmptyIcon.activity}
            title="Sem despesas neste mês"
            description="Registre fornecedores, contas e gastos da oficina pra ver o saldo real do caixa."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowForm(true)}
                iconLeft={<Icon name="plus" size={12} />}
              >
                Nova despesa
              </Button>
            }
          />
        }
        renderCard={(d) => (
          <div className="card p-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-body font-medium text-ink-12">{d.descricao}</div>
                <div className="mt-1">{categoriaTag(d)}</div>
                <div className="text-micro text-ink-7 mt-1">{fmtDate(d.criado_em)}</div>
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="num text-body font-semibold text-orange">
                  − {fmtBRshort(Number(d.valor))}
                </span>
                {deleteBtn(d, true)}
              </div>
            </div>
          </div>
        )}
      />

      {showForm && (
        <NewDespesaForm
          onCancel={() => setShowForm(false)}
          onSaved={() => {
            void mutateDespesas()
            setShowForm(false)
          }}
        />
      )}
    </CollectionShell>
  )
}

function NewDespesaForm({
  onCancel,
  onSaved,
}: {
  onCancel: () => void
  onSaved: () => void
}) {
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [categoria, setCategoria] = useState<DespesaCategoria | ''>('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<{ descricao?: string; valor?: string }>({})

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const n = parseBRMoney(valor)
    const fe: { descricao?: string; valor?: string } = {}
    if (!descricao.trim()) fe.descricao = 'Informe a descrição.'
    if (!Number.isFinite(n) || n <= 0) fe.valor = 'Informe um valor válido.'
    if (fe.descricao || fe.valor) { setFieldError(fe); return }
    setFieldError({})
    setSaving(true)
    setError(null)
    try {
      await criarDespesa({
        descricao: descricao.trim(),
        valor: n,
        categoria: categoria || null,
      })
      onSaved()
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onCancel} title="Nova despesa" size="lg">
      <form onSubmit={submit} className="space-y-3">
        <FieldGrid cols={3}>
          <FormField label="Descrição" error={fieldError.descricao}>
            <input
              autoFocus
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex: Pastilha de freio (Bosch)"
              className="input"
            />
          </FormField>
          <FormField label="Valor (R$)" error={fieldError.valor}>
            <MoneyInput value={valor} onChange={setValor} />
          </FormField>
          <FormField label="Categoria" optional>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as DespesaCategoria | '')}
              className="select"
            >
              <option value="">Sem categoria</option>
              {Object.entries(CATEGORIA_LABELS).map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </select>
          </FormField>
        </FieldGrid>
        {error && <FormAlert tone="danger">{error}</FormAlert>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
