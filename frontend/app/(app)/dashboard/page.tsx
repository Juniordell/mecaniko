'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getDashboard } from '@/lib/api'
import { Spinner } from '@/components/primitives/Spinner'
import type { DashboardResponse } from '@/lib/types'

const fmtBRL = (v: number | string) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v))

const fmtDate = (d: string) => {
  const [, m, day] = d.split('-')
  return `${day}/${m}`
}

const TIPO_LABELS: Record<string, string> = {
  motor: 'Motor',
  freios: 'Freios',
  suspensao: 'Suspensão',
  eletrica: 'Elétrica',
  funilaria: 'Funilaria',
  preventiva: 'Manutenção preventiva',
  manutencao_preventiva: 'Manutenção preventiva',
  manutencao_corretiva: 'Manutenção corretiva',
  revisao: 'Revisão',
  outros: 'Outros',
  sem_categoria: 'Sem categoria',
}

const TIPO_COLORS: Record<string, string> = {
  freios: '#2A6FB7',
  motor: '#E0541E',
  suspensao: '#8B5CF6',
  eletrica: '#F59E0B',
  preventiva: '#1E9E5E',
  manutencao_preventiva: '#1E9E5E',
  manutencao_corretiva: '#E0541E',
  revisao: '#2A6FB7',
  funilaria: '#EC4899',
}

function formatTipo(tipo: string): string {
  if (TIPO_LABELS[tipo]) return TIPO_LABELS[tipo]
  return tipo.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

function tipoColor(tipo: string): string {
  return TIPO_COLORS[tipo] ?? '#9CA3AF'
}

function KpiCard({
  label,
  value,
  note,
  trendUp,
}: {
  label: string
  value: string
  note?: string
  trendUp?: boolean
}) {
  return (
    <div className="bg-surface border border-line rounded-xl p-5">
      <p className="text-[11px] font-medium text-mute mb-2 leading-none">{label}</p>
      <p className="text-[26px] font-bold text-gunmetal tracking-tight leading-none">{value}</p>
      {note && (
        <p
          className={`text-[12px] mt-2.5 font-medium ${
            trendUp === true ? 'text-green' : trendUp === false ? 'text-red-500' : 'text-mute'
          }`}
        >
          {note}
        </p>
      )}
    </div>
  )
}

function BarChart({ data }: { data: [string, string][] }) {
  const values = data.map(([, v]) => Number(v))
  const max = Math.max(...values, 1)
  const hasData = values.some((v) => v > 0)

  return (
    <div>
      <div className="flex items-end gap-[3px] h-28">
        {data.map(([date, v], i) => {
          const pct = Number(v) / max
          const h = hasData && Number(v) === 0 ? 0 : Math.max(pct * 100, 2)
          const isToday = i === data.length - 1
          return (
            <div
              key={date}
              className="flex-1 rounded-t-sm transition-all cursor-default"
              style={{
                height: `${h}%`,
                background: isToday ? '#1C1F23' : Number(v) > 0 ? '#CBD5E1' : '#F1F5F9',
                minHeight: Number(v) > 0 ? '4px' : '0',
              }}
              title={`${fmtDate(date)}: ${fmtBRL(v)}`}
            />
          )
        })}
      </div>
      {data.length > 0 && (
        <div className="flex justify-between mt-2">
          <span className="text-[10px] text-faint">{fmtDate(data[0][0])}</span>
          <span className="text-[10px] text-mute font-medium">Hoje</span>
        </div>
      )}
    </div>
  )
}

function urgencyBadge(dias: number) {
  if (dias <= 7) return 'bg-red-50 text-red-600 border-red-200'
  if (dias <= 30) return 'bg-amber-soft text-amber-700 border-amber-200'
  return 'bg-surface-2 text-mute border-line-soft'
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="p-8"><Spinner /></div>
  if (error) return <div className="p-8 text-red-500 text-sm">Erro: {error}</div>
  if (!data) return null

  const mesAtual = parseFloat(data.faturamento_mes)
  const mesAnt = parseFloat(data.faturamento_mes_anterior)
  const trendPct = mesAnt > 0 ? ((mesAtual - mesAnt) / mesAnt * 100).toFixed(0) : null

  const periodoDate = new Date(data.periodo_inicio)
  const mesNome = periodoDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  const prevDate = new Date(periodoDate)
  prevDate.setMonth(prevDate.getMonth() - 1)
  const mesAnteriorNome = prevDate.toLocaleDateString('pt-BR', { month: 'long' })

  const osAtivas = data.os_rascunho + data.os_em_andamento + data.os_aguardando

  const pipeline = [
    { label: 'Rascunho', value: data.os_rascunho, color: '#9CA3AF', light: '#F3F4F6' },
    { label: 'Em andamento', value: data.os_em_andamento, color: '#2A6FB7', light: '#EFF6FF' },
    { label: 'Aguardando', value: data.os_aguardando, color: '#B7852A', light: '#FFFBEB' },
    { label: 'Concluídas', value: data.os_concluidas_mes, color: '#1E9E5E', light: '#F0FDF4' },
  ]

  const servicosFiltrados = data.servicos_mes.filter((s) => s.total_os > 0)
  const maxServico = Math.max(...servicosFiltrados.map((s) => Number(s.faturamento)), 1)

  // Deduplicate próximos retornos: keep earliest per client+vehicle
  const dedupedRetornos = data.proximos_retornos.reduce<typeof data.proximos_retornos>(
    (acc, r) => {
      const key = `${r.cliente_nome}|${r.veiculo_descricao}`
      if (!acc.find((a) => `${a.cliente_nome}|${a.veiculo_descricao}` === key)) {
        acc.push(r)
      }
      return acc
    },
    [],
  )

  return (
    <div className="p-4 md:p-7 max-w-6xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Dashboard</h1>
          <p className="text-[13px] text-mute mt-0.5 capitalize">
            Pulso da oficina · {mesNome}
          </p>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-5">
        <KpiCard
          label={`Faturamento · ${periodoDate.toLocaleDateString('pt-BR', { month: 'short' })}`}
          value={fmtBRL(data.faturamento_mes)}
          note={mesAtual === 0 ? 'Nenhuma OS paga ainda' : trendPct ? `${mesAtual >= mesAnt ? '↗' : '↘'} ${Math.abs(Number(trendPct))}% vs ${mesAnteriorNome}` : undefined}
          trendUp={trendPct ? mesAtual >= mesAnt : undefined}
        />
        <KpiCard
          label={`Mês anterior · ${mesAnteriorNome}`}
          value={fmtBRL(data.faturamento_mes_anterior)}
        />
        <KpiCard
          label="Ticket médio"
          value={fmtBRL(data.ticket_medio)}
          note={`${data.os_concluidas_mes} OS finalizadas`}
        />
        <KpiCard
          label="Taxa de retorno"
          value={`${parseFloat(data.taxa_retorno).toFixed(0)}%`}
          note={data.top_mecanico ? `Top: ${data.top_mecanico.mecanico_nome}` : undefined}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {/* Left column: Pipeline + Chart */}
        <div className="md:col-span-3 space-y-4">

          {/* Pipeline */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[14px] font-semibold text-gunmetal">Pipeline de OS</p>
                <p className="text-[12px] text-mute mt-0.5">{osAtivas} OS ativas</p>
              </div>
              <Link href="/os" className="text-[12px] text-mute hover:text-gunmetal transition-colors">
                Ver todas →
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {pipeline.map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl p-3.5 border border-line-soft"
                  style={{ background: s.light }}
                >
                  <p className="text-[10px] font-semibold text-mute uppercase tracking-wide leading-tight mb-2">
                    {s.label}
                  </p>
                  <p
                    className="font-mono text-[28px] font-bold leading-none"
                    style={{ color: s.value > 0 ? s.color : '#9CA3AF' }}
                  >
                    {s.value}
                  </p>
                  <div className="mt-3 h-[3px] rounded-full" style={{ background: s.color, opacity: s.value > 0 ? 1 : 0.3 }} />
                </div>
              ))}
            </div>
          </div>

          {/* Bar chart */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <div className="flex items-start justify-between mb-4">
              <p className="text-[13px] font-semibold text-gunmetal">Faturamento por dia</p>
              <p className="text-[11px] text-faint">últimos 14 dias</p>
            </div>
            {data.faturamento_por_dia.every(([, v]) => Number(v) === 0) ? (
              <div className="h-28 flex items-center justify-center">
                <p className="text-[13px] text-faint">Nenhuma OS paga neste período</p>
              </div>
            ) : (
              <BarChart data={data.faturamento_por_dia} />
            )}
          </div>
        </div>

        {/* Right column: Serviços + Retornos */}
        <div className="md:col-span-2 space-y-4">

          {/* Serviços do mês */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <div className="mb-4">
              <p className="text-[14px] font-semibold text-gunmetal">Serviços do mês</p>
              <p className="text-[12px] text-mute mt-0.5">{data.os_concluidas_mes} OS realizadas</p>
            </div>
            {servicosFiltrados.length === 0 ? (
              <p className="text-[13px] text-mute text-center py-6">Nenhum serviço ainda.</p>
            ) : (
              <div className="space-y-4">
                {servicosFiltrados.map((s) => {
                  const pct = (Number(s.faturamento) / maxServico) * 100
                  const color = tipoColor(s.tipo_servico)
                  return (
                    <div key={s.tipo_servico}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[13px] text-gunmetal font-medium">
                          {formatTipo(s.tipo_servico)}
                        </span>
                        <div className="text-right">
                          <span className="text-[12px] font-mono font-semibold text-gunmetal">
                            {fmtBRL(s.faturamento)}
                          </span>
                          <span className="text-[11px] text-faint ml-1.5">· {s.total_os} OS</span>
                        </div>
                      </div>
                      <div className="h-[5px] bg-line rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, background: color }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Próximos retornos */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <p className="text-[14px] font-semibold text-gunmetal mb-4">Próximos retornos</p>
            {dedupedRetornos.length === 0 ? (
              <p className="text-[13px] text-mute text-center py-6">Nenhum retorno agendado.</p>
            ) : (
              <div className="divide-y divide-line-soft">
                {dedupedRetornos.map((r, i) => (
                  <div key={i} className="flex items-center justify-between py-2.5 gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] text-gunmetal font-medium truncate">
                        {r.cliente_nome}
                        {r.veiculo_descricao && (
                          <span className="font-normal text-mute"> · {r.veiculo_descricao}</span>
                        )}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${urgencyBadge(r.dias_restantes)}`}
                    >
                      {r.dias_restantes}d
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
