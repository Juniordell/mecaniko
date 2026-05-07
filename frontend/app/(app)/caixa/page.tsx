'use client'

import { useState } from 'react'
import { criarDespesa, deletarDespesa } from '@/lib/api'
import { useDashboard, useDespesas, mutateDespesas } from '@/lib/cache'
import { SkeletonList } from '@/components/primitives/Skeleton'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { fmtBR, fmtBRshort, fmtDateBR, Icon } from '@/components/primitives/Design'
import type { DespesaCategoria } from '@/lib/types'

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

  const totalDespesas = despesas.reduce((s, d) => s + Number(d.valor), 0)
  const entradas = dash ? Number(dash.faturamento_mes) : 0
  const liquido = entradas - totalDespesas

  const handleDelete = async (id: string) => {
    if (!window.confirm('Apagar esta despesa?')) return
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

  return (
    <div className="content" style={{ maxWidth: 1080 }}>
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
      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <div className="kpi">
          <div className="kpi__label">Entradas · mês</div>
          <div className="kpi__value">{fmtBR(entradas)}</div>
          <div className="kpi__delta kpi__delta--up">OS pagas</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Despesas · mês</div>
          <div className="kpi__value" style={{ color: 'var(--orange)' }}>
            − {fmtBR(totalDespesas)}
          </div>
          <div className="kpi__delta">{despesas.length} lançamento{despesas.length === 1 ? '' : 's'}</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Líquido</div>
          <div
            className="kpi__value"
            style={{ color: liquido >= 0 ? 'var(--green)' : 'var(--red)' }}
          >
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
            <button
              onClick={() => setShowForm(true)}
              className="btn btn--primary btn--sm"
            >
              {Icon.plus(12)} Nova despesa
            </button>
          }
        />
      )}

      {!loading && despesas.length > 0 && (
        <div className="list">
          <div
            className="list__row list__row--head"
            style={{ gridTemplateColumns: '1fr 130px 100px 110px 60px' }}
          >
            <span>Descrição</span>
            <span>Categoria</span>
            <span>Data</span>
            <span style={{ textAlign: 'right' }}>Valor</span>
            <span></span>
          </div>
          {despesas.map((d) => (
            <div
              key={d.id}
              className="list__row"
              style={{ gridTemplateColumns: '1fr 130px 100px 110px 60px' }}
            >
              <span style={{ fontSize: 13, color: 'var(--ink-12)', fontWeight: 500 }}>
                {d.descricao}
              </span>
              <span>
                {d.categoria ? (
                  <span className="tag tag--mute">{CATEGORIA_LABELS[d.categoria] ?? d.categoria}</span>
                ) : (
                  <span style={{ color: 'var(--ink-6)', fontSize: 11.5 }}>—</span>
                )}
              </span>
              <span style={{ fontSize: 12, color: 'var(--ink-9)' }}>{fmtDate(d.criado_em)}</span>
              <span
                className="num"
                style={{
                  fontSize: 13,
                  color: 'var(--orange)',
                  fontWeight: 600,
                  textAlign: 'right',
                }}
              >
                − {fmtBRshort(Number(d.valor))}
              </span>
              <span style={{ textAlign: 'right' }}>
                <button
                  onClick={() => handleDelete(d.id)}
                  disabled={busyId === d.id}
                  aria-label="Apagar"
                  className="h-control-sm w-7 text-ink-7 rounded-md hover:bg-red-soft hover:text-red border border-transparent hover:border-red-deep/20 transition-all flex items-center justify-center ml-auto disabled:opacity-50"
                >
                  ×
                </button>
              </span>
            </div>
          ))}
        </div>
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
    <form
      onSubmit={submit}
      className="bg-surface border border-line rounded-lg p-4 mb-4 space-y-3"
    >
      <p className="text-micro font-semibold text-ink-7 uppercase tracking-widest">Nova despesa</p>
      <div className="grid grid-cols-1 md:grid-cols-[2fr_140px_160px] gap-3">
        <input
          autoFocus
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Ex: Pastilha de freio (Bosch)"
          className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
          required
        />
        <input
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          type="number"
          min="0"
          step="0.01"
          placeholder="0,00"
          className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
          required
        />
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value as DespesaCategoria | '')}
          className="h-control-lg px-3 bg-surface border border-line rounded-md text-sm text-ink-12 focus:outline-none focus:border-ink-12"
        >
          <option value="">Sem categoria</option>
          {Object.entries(CATEGORIA_LABELS).map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
      </div>
      {error && <p className="text-caption text-red">{error}</p>}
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
          {saving ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}
