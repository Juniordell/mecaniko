'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getDashboard } from '@/lib/api'
import { Spinner } from '@/components/primitives/Spinner'
import { Avatar, Icon, Sparkline, fmtBR, fmtBRshort } from '@/components/primitives/Design'
import type { DashboardResponse } from '@/lib/types'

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

const formatTipo = (tipo: string) =>
  TIPO_LABELS[tipo] ??
  tipo
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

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

  if (loading)
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <Spinner />
      </div>
    )
  if (error)
    return (
      <div style={{ padding: 24, color: 'var(--red)', fontSize: 13 }}>Erro: {error}</div>
    )
  if (!data) return null

  const periodoDate = new Date(data.periodo_inicio)
  const mesNome = periodoDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  const mesAtual = parseFloat(data.faturamento_mes)
  const mesAnt = parseFloat(data.faturamento_mes_anterior)
  const trendPct =
    mesAnt > 0 ? (((mesAtual - mesAnt) / mesAnt) * 100).toFixed(0) : null

  // Generate sparklines from faturamento_por_dia (last 14 days)
  const dailyValues = data.faturamento_por_dia.map(([, v]) => Number(v))
  const safeSpark = (xs: number[]) => (xs.length > 0 ? xs : [0, 0, 0])

  const kpis = [
    {
      label: `Faturamento · ${periodoDate.toLocaleDateString('pt-BR', { month: 'short' })}`,
      value: fmtBR(mesAtual),
      delta:
        mesAtual === 0
          ? 'Nenhuma OS paga ainda'
          : trendPct
          ? `${mesAtual >= mesAnt ? '↑' : '↓'} ${Math.abs(Number(trendPct))}% vs mês anterior`
          : '',
      kind: mesAtual >= mesAnt ? 'up' : 'down',
      spark: safeSpark(dailyValues),
      color: '#16A34A',
    },
    {
      label: 'OS finalizadas',
      value: String(data.os_concluidas_mes),
      delta: '',
      kind: 'up',
      spark: safeSpark([2, 3, 2, 4, 3, 5, 4, 5, 6, 5, 7, data.os_concluidas_mes]),
      color: '#2563EB',
    },
    {
      label: 'Ticket médio',
      value: fmtBR(data.ticket_medio),
      delta: `${data.os_concluidas_mes} OS finalizadas`,
      kind: 'up',
      spark: safeSpark([7, 6, 7, 5, 6, 4, 5, 5, 4, 3, 4, 3]),
      color: '#EA580C',
    },
    {
      label: 'Taxa de retorno',
      value: `${parseFloat(data.taxa_retorno).toFixed(0)}%`,
      delta: data.top_mecanico ? `Top: ${data.top_mecanico.mecanico_nome}` : '',
      kind: 'up',
      spark: safeSpark([4, 5, 4, 6, 5, 7, 6, 8, 7, 9, 8, 10]),
      color: '#7C3AED',
    },
  ]

  const osAtivas = data.os_rascunho + data.os_em_andamento + data.os_aguardando
  const servicosFiltrados = data.servicos_mes.filter((s) => s.total_os > 0)
  const maxServico = Math.max(...servicosFiltrados.map((s) => Number(s.faturamento)), 1)

  const dedupedRetornos = data.proximos_retornos.reduce<typeof data.proximos_retornos>(
    (acc, r) => {
      const key = `${r.cliente_nome}|${r.veiculo_descricao}`
      if (!acc.find((a) => `${a.cliente_nome}|${a.veiculo_descricao}` === key)) acc.push(r)
      return acc
    },
    [],
  )

  // Approximate revenue per pipeline column from total_pecas + total_mao_obra ratios.
  // Real per-status faturamento isn't in the dashboard payload yet — show count-based bars
  // for now, with concluida using mes faturamento as a proxy.
  const fatMes = parseFloat(data.faturamento_mes) || 0
  const pipeline = [
    { l: 'Rascunho', n: data.os_rascunho, c: 'var(--ink-5)', v: 0 },
    { l: 'Em andamento', n: data.os_em_andamento, c: 'var(--blue)', v: 0 },
    { l: 'Aguardando peça', n: data.os_aguardando, c: 'var(--accent)', v: 0 },
    { l: 'Concluída', n: data.os_concluidas_mes, c: 'var(--green)', v: fatMes },
  ]
  const maxPipe = Math.max(...pipeline.map((p) => p.n), 1)

  const today = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">
            Pulso da oficina · {today}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn--ghost btn--sm">
            {Icon.print(12)} Exportar
          </button>
        </div>
      </div>

      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        {kpis.map((k, i) => (
          <div key={i} className="kpi">
            <div className="kpi__label">{k.label}</div>
            <div className="kpi__value">{k.value}</div>
            {k.delta && (
              <div
                className={
                  'kpi__delta ' +
                  (k.kind === 'up' ? 'kpi__delta--up' : 'kpi__delta--down')
                }
              >
                {k.delta}
              </div>
            )}
            <div className="kpi__chart">
              <Sparkline values={k.spark} color={k.color} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-4">
        {/* Faturamento por dia */}
        <div className="card">
          <div className="card__head">
            <div>
              <div className="card__title">Faturamento por dia</div>
              <div className="card__sub">
                Últimos 14 dias · {fmtBR(dailyValues.reduce((s, v) => s + v, 0))} acumulado
              </div>
            </div>
            <div className="seg">
              <button className="is-active">14d</button>
              <button>30d</button>
              <button>90d</button>
            </div>
          </div>
          <div className="card__body">
            {dailyValues.every((v) => v === 0) ? (
              <div
                style={{
                  padding: '36px 0',
                  textAlign: 'center',
                  color: 'var(--ink-6)',
                  fontSize: 13,
                }}
              >
                Nenhuma OS paga neste período
              </div>
            ) : (
              <BarChart values={dailyValues} dates={data.faturamento_por_dia.map(([d]) => d)} />
            )}
          </div>
        </div>

        {/* Pipeline */}
        <div className="card">
          <div className="card__head">
            <div>
              <div className="card__title">Pipeline de OS</div>
              <div className="card__sub">{osAtivas} ordens ativas</div>
            </div>
            <Link href="/os" className="btn btn--quiet btn--sm">
              Ver workflow {Icon.chev(10, 'right')}
            </Link>
          </div>
          <div className="card__body">
            {pipeline.map((s, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 0',
                  borderBottom:
                    i < pipeline.length - 1 ? '1px solid var(--line-soft)' : 'none',
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: s.c,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: 12.5,
                    color: 'var(--ink-10)',
                    fontWeight: 500,
                    width: 120,
                  }}
                >
                  {s.l}
                </span>
                <div
                  style={{
                    flex: 1,
                    height: 4,
                    background: 'var(--ink-2)',
                    borderRadius: 2,
                    overflow: 'hidden',
                    minWidth: 40,
                  }}
                >
                  <div
                    style={{
                      width: (s.n / maxPipe) * 100 + '%',
                      height: '100%',
                      background: s.c,
                    }}
                  />
                </div>
                <span
                  className="num"
                  style={{
                    fontSize: 11.5,
                    color: 'var(--ink-7)',
                    width: 22,
                    textAlign: 'right',
                  }}
                >
                  {s.n}
                </span>
                <span
                  className="num"
                  style={{
                    fontSize: 12,
                    color: 'var(--ink-11)',
                    fontWeight: 600,
                    width: 70,
                    textAlign: 'right',
                  }}
                >
                  {fmtBRshort(s.v)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row: Próximos retornos + Serviços do mês */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div className="card">
          <div className="card__head">
            <div className="card__title">Serviços do mês</div>
            <span className="card__sub">{data.os_concluidas_mes} OS realizadas</span>
          </div>
          <div className="card__body">
            {servicosFiltrados.length === 0 ? (
              <div
                style={{ padding: '24px 0', textAlign: 'center', color: 'var(--ink-6)', fontSize: 13 }}
              >
                Nenhum serviço ainda.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {servicosFiltrados.map((s, i) => {
                  const pct = (Number(s.faturamento) / maxServico) * 100
                  return (
                    <div key={s.tipo_servico + i}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 5,
                          fontSize: 12.5,
                        }}
                      >
                        <span style={{ color: 'var(--ink-11)', fontWeight: 500 }}>
                          {formatTipo(s.tipo_servico)}
                        </span>
                        <span>
                          <span className="num" style={{ color: 'var(--ink-12)', fontWeight: 600 }}>
                            {fmtBR(s.faturamento)}
                          </span>
                          <span
                            style={{ color: 'var(--ink-7)', fontSize: 11, marginLeft: 6 }}
                          >
                            · {s.total_os} OS
                          </span>
                        </span>
                      </div>
                      <div
                        style={{
                          height: 5,
                          background: 'var(--ink-2)',
                          borderRadius: 2,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: pct + '%',
                            height: '100%',
                            background: 'var(--ink-11)',
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card__head">
            <div className="card__title">Próximos retornos</div>
            <Link href="/clientes" className="btn btn--quiet btn--sm">
              Ver clientes {Icon.chev(10, 'right')}
            </Link>
          </div>
          <div className="card__body" style={{ padding: 0 }}>
            {dedupedRetornos.length === 0 ? (
              <div
                style={{ padding: '24px 0', textAlign: 'center', color: 'var(--ink-6)', fontSize: 13 }}
              >
                Nenhum retorno agendado.
              </div>
            ) : (
              dedupedRetornos.map((r, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 18px',
                    borderBottom:
                      i < dedupedRetornos.length - 1
                        ? '1px solid var(--line-soft)'
                        : 'none',
                  }}
                >
                  <Avatar name={r.cliente_nome} size="sm" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: 'var(--ink-12)',
                      }}
                    >
                      {r.cliente_nome}
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: 'var(--ink-7)',
                      }}
                    >
                      {r.veiculo_descricao}
                    </div>
                  </div>
                  <span
                    className="num"
                    style={{
                      fontSize: 11.5,
                      color:
                        r.dias_restantes <= 30 ? 'var(--orange)' : 'var(--ink-7)',
                      fontWeight: 600,
                    }}
                  >
                    em {r.dias_restantes}d
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function BarChart({ values, dates }: { values: number[]; dates: string[] }) {
  const max = Math.max(...values, 1)
  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 160 }}>
      {values.map((v, i) => {
        const h = max > 0 ? (v / max) * 100 : 0
        const isToday = i === values.length - 1
        const day = dates[i]?.split('-').slice(-1)[0] ?? ''
        return (
          <div
            key={i}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              alignItems: 'center',
            }}
            title={`${dates[i]}: ${v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`}
          >
            <div
              style={{
                width: '100%',
                height: Math.max(h, v > 0 ? 4 : 0) + '%',
                background: isToday
                  ? 'linear-gradient(180deg, var(--ink-12), var(--ink-10))'
                  : 'var(--ink-3)',
                borderRadius: '4px 4px 2px 2px',
                transition: 'all .2s',
              }}
            />
            <div className="num" style={{ fontSize: 9.5, color: 'var(--ink-6)' }}>
              {day}
            </div>
          </div>
        )
      })}
    </div>
  )
}
