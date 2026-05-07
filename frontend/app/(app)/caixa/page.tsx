'use client'

import { useEffect, useState } from 'react'
import {
  listarDespesas,
  criarDespesa,
  deletarDespesa,
  getDashboard,
} from '@/lib/api'
import { SkeletonList } from '@/components/primitives/Skeleton'
import { fmtBR, fmtBRshort, Icon } from '@/components/primitives/Design'
import type { Despesa, DespesaCategoria, DashboardResponse } from '@/lib/types'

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

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  })

export default function CaixaPage() {
  const [despesas, setDespesas] = useState<Despesa[]>([])
  const [dash, setDash] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const fetchData = () => {
    Promise.all([
      listarDespesas(31).catch(() => [] as Despesa[]),
      getDashboard().catch(() => null),
    ]).then(([d, dr]) => {
      setDespesas(d)
      setDash(dr)
    }).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchData()
  }, [])

  const totalDespesas = despesas.reduce((s, d) => s + Number(d.valor), 0)
  const entradas = dash ? Number(dash.faturamento_mes) : 0
  const liquido = entradas - totalDespesas

  const handleDelete = async (id: string) => {
    if (!window.confirm('Apagar esta despesa?')) return
    setBusyId(id)
    try {
      await deletarDespesa(id)
      setDespesas((prev) => prev.filter((x) => x.id !== id))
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

      {error && <p className="text-[13px] text-red-500 mb-4">Erro: {error}</p>}

      {showForm && (
        <NewDespesaForm
          onCancel={() => setShowForm(false)}
          onSaved={(d) => {
            setDespesas((prev) => [d, ...prev])
            setShowForm(false)
          }}
        />
      )}

      {loading && <SkeletonList rows={5} cols={4} />}

      {!loading && despesas.length === 0 && !showForm && (
        <div className="empty">
          Nenhuma despesa registrada no mês.
        </div>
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
                  className="h-7 w-7 text-mute rounded-md hover:bg-red-50 hover:text-red border border-transparent hover:border-red-200 transition-all flex items-center justify-center ml-auto disabled:opacity-50"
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
  onSaved: (d: Despesa) => void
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
      const d = await criarDespesa({
        descricao: descricao.trim(),
        valor: n,
        categoria: categoria || null,
      })
      onSaved(d)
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
      <p className="text-[11px] font-semibold text-mute uppercase tracking-widest">Nova despesa</p>
      <div className="grid grid-cols-1 md:grid-cols-[2fr_140px_160px] gap-3">
        <input
          autoFocus
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Ex: Pastilha de freio (Bosch)"
          className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal focus:outline-none focus:border-gunmetal"
          required
        />
        <input
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          type="number"
          min="0"
          step="0.01"
          placeholder="0,00"
          className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal focus:outline-none focus:border-gunmetal"
          required
        />
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value as DespesaCategoria | '')}
          className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal focus:outline-none focus:border-gunmetal"
        >
          <option value="">Sem categoria</option>
          {Object.entries(CATEGORIA_LABELS).map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
      </div>
      {error && <p className="text-[12px] text-red-500">{error}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-4 border border-line bg-surface text-[13px] font-medium text-gunmetal rounded-md hover:border-gunmetal transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-9 px-4 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50"
        >
          {saving ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}
