'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getDashboard } from '@/lib/api'
import { Spinner } from '@/components/primitives/Spinner'
import type { DashboardResponse } from '@/lib/types'

const fmtBRL = (v: number | string) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v))

const TIPO_LABELS: Record<string, string> = {
  motor: 'Motor',
  freios: 'Freios',
  suspensao: 'Suspensão',
  eletrica: 'Elétrica',
  funilaria: 'Funilaria',
  preventiva: 'Preventiva',
  outros: 'Outros',
  sem_categoria: 'Sem categoria',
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
      <p className="text-[12px] text-mute mb-2 font-medium">{label}</p>
      <p className="text-[26px] font-bold text-gunmetal tracking-tight leading-none">{value}</p>
      {note && (
        <p className={`text-[12px] mt-2 ${trendUp === true ? 'text-green' : trendUp === false ? 'text-red-500' : 'text-mute'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

function BarChart({ data }: { data: [string, string][] }) {
  const values = data.map(([, v]) => Number(v))
  const max = Math.max(...values, 1)
  return (
    <div className="flex items-end gap-[3px] h-16">
      {data.map(([date, v], i) => {
        const h = Math.max((Number(v) / max) * 100, 2)
        const isToday = i === data.length - 1
        return (
          <div
            key={date}
            className="flex-1 rounded-sm transition-all"
            style={{
              height: `${h}%`,
              background: isToday ? '#1C1F23' : '#E5E7EB',
            }}
            title={`${date}: ${fmtBRL(v)}`}
          />
        )
      })}
    </div>
  )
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

  const mesNome = new Date(data.periodo_inicio).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  const mesAnteriorNome = new Date(data.periodo_inicio).toLocaleDateString('pt-BR', { month: 'long' })

  const meAtual = parseFloat(data.faturamento_mes)
  const mesAnt = parseFloat(data.faturamento_mes_anterior)
  const trendPct = mesAnt > 0
    ? ((meAtual - mesAnt) / mesAnt * 100).toFixed(0)
    : null

  const osAtivas = data.os_rascunho + data.os_em_andamento + data.os_aguardando
  const maxServico = Math.max(...data.servicos_mes.map(s => s.total_os), 1)

  const pipeline = [
    { label: 'Rascunho', value: data.os_rascunho, color: '#9CA3AF' },
    { label: 'Em andamento', value: data.os_em_andamento, color: '#2A6FB7' },
    { label: 'Aguardando', value: data.os_aguardando, color: '#B7852A' },
    { label: 'Concluídas', value: data.os_concluidas_mes, color: '#1E9E5E' },
  ]

  return (
    <div className="p-4 md:p-7 max-w-6xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Dashboard</h1>
          <p className="text-[13px] text-mute mt-0.5 capitalize">Pulso da oficina · {mesNome}</p>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-5">
        <KpiCard
          label={`Faturamento · ${new Date(data.periodo_inicio).toLocaleDateString('pt-BR', { month: 'short' })}`}
          value={fmtBRL(data.faturamento_mes)}
          note={meAtual === 0 ? 'Nenhuma OS paga ainda' : undefined}
        />
        <KpiCard
          label="Mês anterior"
          value={fmtBRL(data.faturamento_mes_anterior)}
          note={trendPct ? `${meAtual >= mesAnt ? '↗' : '↘'} ${Math.abs(Number(trendPct))}% vs ${mesAnteriorNome}` : undefined}
          trendUp={trendPct ? meAtual >= mesAnt : undefined}
        />
        <KpiCard
          label="Ticket médio"
          value={fmtBRL(data.ticket_medio)}
          note={`${data.os_concluidas_mes} OS finalizadas`}
        />
        <KpiCard
          label="Taxa de retorno"
          value={`${parseFloat(data.taxa_retorno).toFixed(0)}%`}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {/* Left column: Pipeline + Chart */}
        <div className="md:col-span-3 space-y-4">
          {/* Pipeline */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <div className="flex items-start justify-between mb-1">
              <div>
                <p className="text-[14px] font-semibold text-gunmetal">Pipeline de OS</p>
                <p className="text-[12px] text-mute">{osAtivas} OS ativas</p>
              </div>
              <Link href="/os" className="text-[12px] text-mute hover:text-gunmetal transition-colors">
                Ver todas →
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-2.5 mt-4">
              {pipeline.map((s) => (
                <div key={s.label} className="bg-surface-2 rounded-lg p-3.5">
                  <p className="text-[11px] text-mute leading-tight mb-2">{s.label}</p>
                  <p className="font-mono text-[24px] font-bold text-gunmetal leading-none">{s.value}</p>
                  <div className="mt-2.5 h-[3px] rounded-full" style={{ background: s.color }} />
                </div>
              ))}
            </div>
          </div>

          {/* Bar chart */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <p className="text-[13px] font-semibold text-gunmetal mb-4">
              Faturamento por dia · últimos 14 dias
            </p>
            <BarChart data={data.faturamento_por_dia} />
          </div>
        </div>

        {/* Right column: Serviços + Retornos */}
        <div className="md:col-span-2 space-y-4">
          {/* Serviços do mês */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <p className="text-[14px] font-semibold text-gunmetal mb-0.5">Serviços do mês</p>
            <p className="text-[12px] text-mute mb-4">{data.os_concluidas_mes} OS realizadas</p>
            {data.servicos_mes.length === 0 ? (
              <p className="text-sm text-mute text-center py-4">Nenhum serviço ainda.</p>
            ) : (
              <div className="space-y-3.5">
                {data.servicos_mes.map((s) => (
                  <div key={s.tipo_servico}>
                    <div className="flex justify-between text-[13px] mb-1.5">
                      <span className="text-gunmetal font-medium">
                        {TIPO_LABELS[s.tipo_servico] ?? s.tipo_servico}
                      </span>
                      <span className="text-mute font-mono text-[12px]">
                        {s.total_os} OS · {fmtBRL(s.faturamento)}
                      </span>
                    </div>
                    <div className="h-[3px] bg-line rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gunmetal rounded-full"
                        style={{ width: `${(s.total_os / maxServico) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Próximos retornos */}
          <div className="bg-surface border border-line rounded-xl p-5">
            <p className="text-[14px] font-semibold text-gunmetal mb-4">Próximos retornos</p>
            {data.proximos_retornos.length === 0 ? (
              <p className="text-sm text-mute text-center py-4">Nenhum retorno agendado.</p>
            ) : (
              <div className="space-y-0 divide-y divide-line-soft">
                {data.proximos_retornos.map((r, i) => (
                  <div key={i} className="flex items-center justify-between py-3 text-[13px]">
                    <span className="text-gunmetal font-medium">
                      {r.cliente_nome}
                      <span className="text-mute font-normal"> · {r.veiculo_descricao}</span>
                    </span>
                    <span className="text-mute font-mono text-[12px] shrink-0 ml-3">
                      em {r.dias_restantes}d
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
