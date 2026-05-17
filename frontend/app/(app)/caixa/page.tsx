'use client'

import { useState } from 'react'
import { criarDespesa, deletarDespesa } from '@/lib/api'
import { useDashboard, useDespesas, mutateDespesas } from '@/lib/cache'
import { SkeletonList } from '@/components/primitives/Skeleton'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { fmtBR, fmtBRshort, fmtDateBR, Icon } from '@/components/primitives/Design'
import { DataTable, type Column } from '@/components/primitives/DataTable'
import { FieldGrid, FormAlert } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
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
  const { data: despesas = [], isLoading } = useDespesas(31)
  const { data: dash } = useDashboard()
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const loading = isLoading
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
      <span className="tag tag--mute">{CATEGORIA_LABELS[d.categoria] ?? d.categoria}</span>
    ) : (
      <span className="text-micro text-ink-6">—</span>
    )

  const deleteBtn = (d: Despesa) => (
    <button
      onClick={() => handleDelete(d.id)}
      disabled={busyId === d.id}
      aria-label="Apagar"
      className="h-control-sm w-7 text-ink-7 rounded-md hover:bg-red-soft hover:text-red border border-transparent hover:border-red-deep/20 transition-all flex items-center justify-center ml-auto disabled:opacity-50"
    >
      ×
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
    { key: 'acoes', header: '', width: '60px', align: 'right', render: deleteBtn },
  ]

  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Caixa do mês</h1>
          <p className="page-sub">
            Entradas das OS pagas menos despesas registradas
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="btn btn--primary btn--sm"
        >
          {Icon.plus(12)} Nova despesa
        </button>
      </div>

      {/* KPI strip */}
      <div className="kpi-grid mb-4">
        <div className="kpi">
          <div className="kpi__label">Entradas · mês</div>
          <div className="kpi__value">{fmtBR(entradas)}</div>
          <div className="kpi__delta kpi__delta--up">OS pagas</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Despesas · mês</div>
          <div className="kpi__value text-orange">
            − {fmtBR(totalDespesas)}
          </div>
          <div className="kpi__delta">{despesas.length} lançamento{despesas.length === 1 ? '' : 's'}</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Líquido</div>
          <div className={`kpi__value ${liquido >= 0 ? 'text-green' : 'text-red'}`}>
            {fmtBR(liquido)}
          </div>
          <div className="kpi__delta">
            {liquido >= 0 ? 'Saldo positivo' : 'Saldo negativo'}
          </div>
        </div>
      </div>

      {error && <p className="text-body text-red mb-4" role="alert" aria-live="polite">Erro: {error}</p>}

      {showForm && (
        <NewDespesaForm
          onCancel={() => setShowForm(false)}
          onSaved={() => {
            void mutateDespesas()
            setShowForm(false)
          }}
        />
      )}

      {loading && <SkeletonList rows={5} cols={4} />}

      {!loading && despesas.length === 0 && !showForm && (
        <EmptyState
          icon={EmptyIcon.activity}
          title="Sem despesas neste mês"
          description="Registre fornecedores, contas e gastos da oficina pra ver o saldo real do caixa."
          action={
            <Button variant="primary" size="sm" onClick={() => setShowForm(true)}>
              {Icon.plus(12)} Nova despesa
            </Button>
          }
        />
      )}

      {!loading && despesas.length > 0 && (
        <DataTable<Despesa>
          columns={columns}
          rows={despesas}
          getRowKey={(d) => d.id}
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
                  {deleteBtn(d)}
                </div>
              </div>
            </div>
          )}
        />
      )}
    </div>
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const n = parseFloat(valor)
    if (!descricao.trim() || !Number.isFinite(n) || n <= 0) {
      setError('Informe descrição e valor válidos.')
      return
    }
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
    <form onSubmit={submit} className="card p-4 mb-4 space-y-3">
      <p className="text-micro font-semibold text-ink-7 uppercase tracking-widest">Nova despesa</p>
      <FieldGrid cols={3}>
        <FormField label="Descrição">
          <input
            autoFocus
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Ex: Pastilha de freio (Bosch)"
            className="input"
            required
          />
        </FormField>
        <FormField label="Valor (R$)">
          <input
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="0,00"
            className="input"
            required
          />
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
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={saving}>
          {saving ? 'Salvando…' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}
