'use client'

import { useEffect, useState } from 'react'
import { getDashboard } from '@/lib/api'
import { formatBRL } from '@/lib/utils'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { Spinner } from '@/components/primitives/Spinner'
import type { DashboardResponse } from '@/lib/types'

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

  const mesAnterior = parseFloat(data.faturamento_mes_anterior)
  const meAtual = parseFloat(data.faturamento_mes)
  const trend = mesAnterior > 0
    ? `${meAtual >= mesAnterior ? '↗' : '↘'} ${Math.abs(((meAtual - mesAnterior) / mesAnterior) * 100).toFixed(0)}% vs mês anterior`
    : undefined

  return (
    <div className="p-4 md:p-7 max-w-5xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-bold text-gunmetal tracking-tight">Dashboard</h1>
          <p className="text-[13px] text-mute mt-1">Pulso da oficina</p>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-5">
        <KpiCard label="Faturamento do mês" value={formatBRL(data.faturamento_mes)} trend={trend} trendUp={meAtual >= mesAnterior} />
        <KpiCard label="Mês anterior" value={formatBRL(data.faturamento_mes_anterior)} />
        <KpiCard label="Ticket médio" value={formatBRL(data.ticket_medio)} />
        <KpiCard label="Taxa de retorno" value={`${parseFloat(data.taxa_retorno).toFixed(0)}%`} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Pipeline */}
        <div className="bg-surface border border-line rounded-lg p-5">
          <div className="text-[14px] font-semibold text-gunmetal mb-1">Pipeline de OS</div>
          <div className="text-[12px] text-mute mb-4">Ordens ativas</div>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: 'Abertas', value: data.os_abertas, color: 'var(--tw-color-mute, #6B7280)' },
              { label: 'Em andamento', value: data.os_em_andamento, color: '#2A6FB7' },
              { label: 'Concluídas', value: data.os_concluidas_mes, color: '#1E9E5E' },
            ].map((s) => (
              <div key={s.label} className="bg-surface-2 rounded-md p-3.5">
                <div className="text-[11px] text-mute mb-2">{s.label}</div>
                <div className="font-mono text-[22px] font-bold text-gunmetal">{s.value}</div>
                <div className="mt-2 h-[3px] rounded-sm" style={{ background: s.color, opacity: 0.85 }} />
              </div>
            ))}
          </div>
        </div>

        {/* Top clientes */}
        <div className="bg-surface border border-line rounded-lg p-5">
          <div className="text-[14px] font-semibold text-gunmetal mb-1">Top Clientes</div>
          <div className="text-[12px] text-mute mb-4">Por faturamento</div>
          {data.top_clientes.length === 0 ? (
            <p className="text-sm text-mute text-center py-6">Nenhum dado ainda.</p>
          ) : (
            <div className="flex flex-col divide-y divide-line-soft">
              {data.top_clientes.map((c) => (
                <div key={c.cliente_id} className="flex items-center justify-between py-2.5 text-[13px]">
                  <span className="text-gunmetal font-medium truncate flex-1 min-w-0 pr-2">{c.cliente_nome}</span>
                  <span className="font-mono text-gunmetal font-semibold shrink-0">{c.total_gasto}</span>
                  <span className="text-mute text-xs ml-3 shrink-0">{c.total_os} OS</span>
                </div>
              ))}
            </div>
          )}

          {data.servicos_mes.length > 0 && (
            <>
              <div className="text-[13px] font-semibold text-gunmetal mt-5 mb-3">Serviços do mês</div>
              <div className="flex flex-col gap-3">
                {data.servicos_mes.map((s) => (
                  <div key={s.tipo_servico}>
                    <div className="flex justify-between text-[13px] mb-1.5">
                      <span className="text-gunmetal">{s.tipo_servico}</span>
                      <span className="text-mute">{s.total_os} OS</span>
                    </div>
                    <div className="h-1 bg-line rounded-full overflow-hidden">
                      <div className="h-full bg-gunmetal rounded-full" style={{ width: `${Math.min((s.total_os / Math.max(...data.servicos_mes.map(x => x.total_os))) * 100, 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {data.top_mecanico && (
        <div className="mt-4 bg-surface border border-line rounded-lg p-4 flex items-center justify-between text-[13px]">
          <span className="text-gunmetal font-medium">Top mecânico: {data.top_mecanico.mecanico_nome}</span>
          <span className="font-mono font-semibold text-gunmetal">{data.top_mecanico.total_faturado}</span>
          <span className="text-mute">{data.top_mecanico.total_os} OS</span>
        </div>
      )}
    </div>
  )
}
