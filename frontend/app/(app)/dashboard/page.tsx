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
  if (error) return <div className="p-8 text-red-400">Erro: {error}</div>
  if (!data) return null

  const mesAnterior = parseFloat(data.faturamento_mes_anterior)
  const meAtual = parseFloat(data.faturamento_mes)
  const trend = mesAnterior > 0
    ? `${meAtual >= mesAnterior ? '+' : ''}${(((meAtual - mesAnterior) / mesAnterior) * 100).toFixed(0)}% vs mês anterior`
    : undefined

  return (
    <main className="min-h-screen bg-gunmetal text-offwhite p-4 max-w-lg mx-auto space-y-6">
      <h1 className="text-lg font-semibold">Dashboard</h1>

      <section className="grid grid-cols-2 gap-3">
        <KpiCard label="Faturamento do Mês" value={formatBRL(data.faturamento_mes)} trend={trend} />
        <KpiCard label="Mês Anterior" value={formatBRL(data.faturamento_mes_anterior)} />
        <KpiCard label="Ticket Médio" value={formatBRL(data.ticket_medio)} />
        <KpiCard label="Mão de Obra" value={formatBRL(data.total_mao_obra_mes)} />
        <KpiCard label="Peças" value={formatBRL(data.total_pecas_mes)} />
        <KpiCard label="Taxa de Retorno" value={`${parseFloat(data.taxa_retorno).toFixed(0)}%`} />
      </section>

      <section>
        <h2 className="text-sm font-semibold mb-2 text-offwhite/70">Pipeline</h2>
        <div className="grid grid-cols-3 gap-3">
          <KpiCard label="Abertas" value={String(data.os_abertas)} />
          <KpiCard label="Em andamento" value={String(data.os_em_andamento)} />
          <KpiCard label="Concluídas" value={String(data.os_concluidas_mes)} />
        </div>
      </section>

      {data.top_clientes.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold mb-2 text-offwhite/70">Top Clientes</h2>
          <div className="space-y-1">
            {data.top_clientes.map((c) => (
              <div key={c.cliente_id} className="flex items-center gap-2 text-sm bg-white/5 rounded p-2">
                <span className="flex-1 min-w-0 truncate">{c.cliente_nome}</span>
                <span className="text-yellow shrink-0">{c.total_gasto}</span>
                <span className="text-offwhite/50 shrink-0">{c.total_os} OS</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {data.servicos_mes.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold mb-2 text-offwhite/70">Serviços do Mês</h2>
          <ul className="space-y-1">
            {data.servicos_mes.map((s) => (
              <li key={s.tipo_servico} className="flex justify-between text-sm bg-white/5 rounded p-2">
                <span>{s.tipo_servico}</span>
                <span className="text-offwhite/50">{s.total_os} OS</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.top_mecanico && (
        <section>
          <h2 className="text-sm font-semibold mb-2 text-offwhite/70">Top Mecânico</h2>
          <div className="flex justify-between text-sm bg-white/5 rounded p-2">
            <span>{data.top_mecanico.mecanico_nome}</span>
            <span className="text-yellow">{data.top_mecanico.total_faturado}</span>
            <span className="text-offwhite/50">{data.top_mecanico.total_os} OS</span>
          </div>
        </section>
      )}

      {data.mecanicos_ociosos && data.mecanicos_ociosos.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold mb-2 text-offwhite/70">Mecânicos Ociosos</h2>
          <ul className="space-y-1">
            {data.mecanicos_ociosos.map((nome) => (
              <li key={nome} className="text-sm bg-white/5 rounded p-2 text-offwhite/70">
                {nome}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
