'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useDashboard, useMe } from '@/lib/cache'
import { SkeletonKpiGrid } from '@/components/primitives/Skeleton'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { Avatar, Icon, Sparkline, fmtBR, fmtBRshort } from '@/components/primitives/Design'
import { listarAuditLog, type AuditLogEntry } from '@/lib/api'

const fmtRelative = (iso: string | null): string => {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'agora'
  if (mins < 60) return `há ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `há ${hours}h`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'ontem'
  return `há ${days} dias`
}

const ACTION_LABELS: Record<string, { kind: 'finalizou' | 'aprovou' | 'aguardando' | 'criada'; tpl: (e: AuditLogEntry) => React.ReactNode }> = {
  'os.created': {
    kind: 'criada',
    tpl: (e) => (
      <span>
        OS <strong>{(e.meta?.numero as string) ?? '—'}</strong> criada
        {e.user_email && <> por <strong>{e.user_email}</strong></>}
      </span>
    ),
  },
  'os.started': {
    kind: 'aguardando',
    tpl: (e) => (
      <span>
        OS <strong>{(e.meta?.numero as string) ?? '—'}</strong> iniciada
      </span>
    ),
  },
  'os.completed': {
    kind: 'finalizou',
    tpl: (e) => (
      <span>
        OS <strong>{(e.meta?.numero as string) ?? '—'}</strong> concluída
        {e.meta?.total ? <> · {fmtBR(Number(e.meta.total))}</> : null}
      </span>
    ),
  },
  'os.paid': {
    kind: 'finalizou',
    tpl: (e) => (
      <span>
        OS <strong>{(e.meta?.numero as string) ?? '—'}</strong> paga
        {e.meta?.total ? <> · {fmtBR(Number(e.meta.total))}</> : null}
      </span>
    ),
  },
  'os.cancelled': {
    kind: 'aguardando',
    tpl: (e) => (
      <span>
        OS <strong>{(e.meta?.numero as string) ?? '—'}</strong> cancelada
      </span>
    ),
  },
  'user.created': {
    kind: 'aprovou',
    tpl: (e) => (
      <span>
        Usuário <strong>{(e.meta?.email as string) ?? ''}</strong> criado
      </span>
    ),
  },
  'membership.granted': {
    kind: 'aprovou',
    tpl: (e) => (
      <span>
        <strong>{(e.meta?.email as string) ?? 'Usuário'}</strong> ganhou acesso
      </span>
    ),
  },
}

interface ActivityEvent {
  id: string
  kind: 'finalizou' | 'aprovou' | 'aguardando' | 'criada'
  text: React.ReactNode
  when: string
}

function mapAuditToActivity(entries: AuditLogEntry[]): ActivityEvent[] {
  return entries
    .map((e) => {
      const cfg = ACTION_LABELS[e.action]
      if (!cfg) return null
      return {
        id: e.id,
        kind: cfg.kind,
        text: cfg.tpl(e),
        when: fmtRelative(e.criado_em),
      }
    })
    .filter((x): x is ActivityEvent => x !== null)
    .slice(0, 5)
}

export default function DashboardPage() {
  const { data, error: dashError, isLoading: dashLoading } = useDashboard()
  const { data: me } = useMe()
  const loading = dashLoading
  const error = dashError ? String(dashError) : null

  // Activity feed reads the real audit log (Sprint #29). Falls back to empty
  // when the user is not admin (audit endpoint requires admin role) or the
  // log is empty — never falls back to the synthetic stream that mixed
  // "current state" with "past events".
  const [activity, setActivity] = useState<ActivityEvent[]>([])
  const isAdmin = me?.user_role === 'admin'
  useEffect(() => {
    if (!isAdmin) return
    listarAuditLog({ limit: 20 })
      .then((entries) => setActivity(mapAuditToActivity(entries)))
      .catch(() => setActivity([]))
  }, [isAdmin])

  if (loading)
    return (
      <div className="content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-sub">Carregando…</p>
          </div>
        </div>
        <SkeletonKpiGrid />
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
  const dedupedRetornos = data.proximos_retornos.reduce<typeof data.proximos_retornos>(
    (acc, r) => {
      const key = `${r.cliente_nome}|${r.veiculo_descricao}`
      if (!acc.find((a) => `${a.cliente_nome}|${a.veiculo_descricao}` === key)) acc.push(r)
      return acc
    },
    [],
  )

  // Real per-status revenue from the backend SUM(total) GROUP BY status.
  const fatStatus = data.faturamento_por_status ?? {}
  const pipeline = [
    {
      l: 'Rascunho',
      n: data.os_rascunho,
      c: 'var(--ink-5)',
      v: parseFloat(fatStatus.rascunho ?? '0') || 0,
    },
    {
      l: 'Em andamento',
      n: data.os_em_andamento,
      c: 'var(--blue)',
      v: parseFloat(fatStatus.em_andamento ?? '0') || 0,
    },
    {
      l: 'Aguardando peça',
      n: data.os_aguardando,
      c: 'var(--accent)',
      v: parseFloat(fatStatus.aguardando ?? '0') || 0,
    },
    {
      l: 'Concluída',
      n: data.os_concluidas_mes,
      c: 'var(--green)',
      v: parseFloat(fatStatus.concluida ?? '0') || 0,
    },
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
          </div>
          <div className="card__body">
            {dailyValues.every((v) => v === 0) ? (
              <EmptyState
                inline
                icon={EmptyIcon.activity}
                title="Sem faturamento ainda"
                description="Quando uma OS for paga, ela aparece aqui."
              />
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

      {/* Bottom row: Próximos retornos + Atividade recente */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div className="card">
          <div className="card__head">
            <div className="card__title">Próximos retornos</div>
            <Link href="/clientes" className="btn btn--quiet btn--sm">
              Ver clientes {Icon.chev(10, 'right')}
            </Link>
          </div>
          <div className="card__body" style={{ padding: 0 }}>
            {dedupedRetornos.length === 0 ? (
              <div style={{ padding: '8px 18px 18px' }}>
                <EmptyState
                  inline
                  icon={EmptyIcon.calendar}
                  title="Sem retornos agendados"
                  description="Clientes que precisam voltar à oficina aparecem aqui."
                />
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

        <div className="card">
          <div className="card__head">
            <div className="card__title">Atividade recente</div>
            <Link href="/os" className="btn btn--quiet btn--sm">
              Ver tudo {Icon.chev(10, 'right')}
            </Link>
          </div>
          <div className="card__body">
            {!isAdmin ? (
              <EmptyState
                inline
                icon={EmptyIcon.users}
                title="Apenas administradores"
                description="O histórico de ações fica disponível para o dono da oficina."
              />
            ) : activity.length === 0 ? (
              <EmptyState
                inline
                icon={EmptyIcon.activity}
                title="Nada por aqui ainda"
                description="As ações da equipe (criar OS, finalizar, pagar) aparecem aqui."
              />
            ) : (
              <div className="timeline">
                {activity.map((e) => (
                  <div key={e.id} className="timeline__item">
                    <div
                      className={
                        'timeline__dot' +
                        (e.kind === 'criada' ? '' : ' timeline__dot--active')
                      }
                    >
                      {e.kind === 'finalizou' && Icon.check(10)}
                      {e.kind === 'aprovou' && Icon.whats(10)}
                      {e.kind === 'aguardando' && Icon.flag(10)}
                      {e.kind === 'criada' && Icon.plus(10)}
                    </div>
                    <div>
                      <div className="timeline__txt">{e.text}</div>
                      <div className="timeline__time">{e.when}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Comissões — only when at least one mecânico has comissao_pct configured */}
      {data.comissoes_mes && data.comissoes_mes.length > 0 && (
        <div className="card mt-4">
          <div className="card__head">
            <div>
              <div className="card__title">Comissões a pagar · {mesNome}</div>
              <div className="card__sub">
                {fmtBR(
                  data.comissoes_mes.reduce(
                    (s, c) => s + Number(c.comissao_valor),
                    0,
                  ),
                )}{' '}
                no total · sobre OS pagas no mês
              </div>
            </div>
          </div>
          <div className="card__body" style={{ padding: 0 }}>
            {data.comissoes_mes.map((c, i) => (
              <div
                key={c.mecanico_id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 18px',
                  borderBottom:
                    i < data.comissoes_mes.length - 1
                      ? '1px solid var(--line-soft)'
                      : 'none',
                }}
              >
                <Avatar name={c.mecanico_nome} size="sm" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--ink-12)',
                    }}
                  >
                    {c.mecanico_nome}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-7)' }}>
                    {c.total_os} OS · M.O. {fmtBRshort(Number(c.total_mao_obra))}
                  </div>
                </div>
                <span
                  className="num"
                  style={{
                    fontSize: 11,
                    color: 'var(--ink-7)',
                    fontWeight: 600,
                    width: 50,
                    textAlign: 'right',
                  }}
                >
                  {Number(c.comissao_pct).toFixed(0)}%
                </span>
                <span
                  className="num"
                  style={{
                    fontSize: 13,
                    color: 'var(--ink-12)',
                    fontWeight: 700,
                    minWidth: 90,
                    textAlign: 'right',
                  }}
                >
                  {fmtBR(Number(c.comissao_valor))}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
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
