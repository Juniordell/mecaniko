'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/primitives/Button'
import { useDashboard, mutateDashboard, useMe } from '@/lib/cache'
import { SkeletonKpiGrid } from '@/components/primitives/Skeleton'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { Avatar, Icon, fmtBR, fmtBRshort, fmtDateBR } from '@/components/primitives/Design'
import { PageShell } from '@/components/primitives/Layout'
import { MetricCard } from '@/components/primitives/MetricCard'
import { StatusDot, type DotTone } from '@/components/primitives/StatusDot'
import { FormAlert } from '@/components/primitives/Form'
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

const ACTION_LABELS: Record<string, { kind: 'finalizou' | 'aprovou' | 'aguardando' | 'criada' | 'acesso'; tpl: (e: AuditLogEntry) => React.ReactNode }> = {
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
    kind: 'acesso',
    tpl: (e) => (
      <span>
        Usuário <strong>{(e.meta?.email as string) ?? ''}</strong> criado
      </span>
    ),
  },
  'membership.granted': {
    kind: 'acesso',
    tpl: (e) => (
      <span>
        <strong>{(e.meta?.email as string) ?? 'Usuário'}</strong> ganhou acesso
      </span>
    ),
  },
}

interface ActivityEvent {
  id: string
  kind: 'finalizou' | 'aprovou' | 'aguardando' | 'criada' | 'acesso'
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
      <PageShell title="Dashboard" subtitle="Carregando...">
        <SkeletonKpiGrid />
      </PageShell>
    )
  if (error)
    return (
      <PageShell title="Dashboard" subtitle="Pulso da oficina">
        <FormAlert tone="danger">
          Não foi possível carregar o painel. Verifique a conexão e tente
          novamente.
        </FormAlert>
        <div className="mt-3">
          <Button variant="ghost" onClick={() => mutateDashboard()}>
            Tentar novamente
          </Button>
        </div>
      </PageShell>
    )
  if (!data) return null

  const periodoDate = new Date(data.periodo_inicio)
  const mesNome = fmtDateBR(periodoDate, 'monthYear')

  const mesAtual = parseFloat(data.faturamento_mes)
  const mesAnt = parseFloat(data.faturamento_mes_anterior)
  const trendPct =
    mesAnt > 0 ? (((mesAtual - mesAnt) / mesAnt) * 100).toFixed(0) : null

  // Sparklines are all derived from backend daily-series — no more
  // hardcoded mock arrays. Taxa de retorno is a 90-day rolling % so it
  // doesn't have a meaningful daily timeline; its KPI shows no
  // sparkline (the Sparkline component falls back to nothing when the
  // array is empty/single-valued).
  const dailyFaturamento = data.faturamento_por_dia.map(([, v]) => Number(v))
  const dailyOSCount = (data.os_concluidas_por_dia ?? []).map(([, v]) => Number(v))
  const dailyTicket = (data.ticket_medio_por_dia ?? []).map(([, v]) => Number(v))
  const safeSpark = (xs: number[]) => (xs.length > 0 ? xs : [0, 0, 0])

  // KPI config for <MetricCard>. Colors are TOKENS (var(--…)), not raw
  // hex (design rewrite Phase 4) — answers what / vs-what / source /
  // next via label · delta · source · href.
  const kpis: {
    label: string
    value: string
    deltaText?: string
    deltaDir?: 'up' | 'down'
    spark: number[]
    sparkColor: string
    source: string
    href: string
  }[] = [
    {
      label: `Faturamento · ${periodoDate.toLocaleDateString('pt-BR', { month: 'short' })}`,
      value: fmtBR(mesAtual),
      deltaText:
        mesAtual === 0
          ? 'Nenhuma OS paga ainda'
          : trendPct
          ? `${Math.abs(Number(trendPct))}% vs mês anterior`
          : undefined,
      deltaDir: mesAtual === 0 || !trendPct ? undefined : mesAtual >= mesAnt ? 'up' : 'down',
      spark: safeSpark(dailyFaturamento),
      sparkColor: 'var(--green)',
      source: `Período: ${mesNome} · OS pagas`,
      href: '/caixa',
    },
    {
      label: 'OS finalizadas',
      value: String(data.os_concluidas_mes),
      spark: safeSpark(dailyOSCount),
      sparkColor: 'var(--blue)',
      source: `Período: ${mesNome}`,
      href: '/os',
    },
    {
      label: 'Ticket médio',
      value: fmtBR(data.ticket_medio),
      deltaText: `${data.os_concluidas_mes} OS finalizadas`,
      spark: safeSpark(dailyTicket),
      sparkColor: 'var(--orange)',
      source: `Período: ${mesNome}`,
      href: '/os',
    },
    {
      label: 'Taxa de retorno',
      value: `${parseFloat(data.taxa_retorno).toFixed(0)}%`,
      // 90-day rolling metric, no daily series → no sparkline.
      spark: [] as number[],
      sparkColor: 'var(--violet)',
      source: 'Janela: últimos 90 dias',
      href: '/clientes',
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
  const pipeline: { l: string; n: number; c: string; tone: DotTone; v: number }[] = [
    {
      l: 'Rascunho',
      n: data.os_rascunho,
      c: 'var(--ink-5)',
      tone: 'neutral',
      v: parseFloat(fatStatus.rascunho ?? '0') || 0,
    },
    {
      l: 'Em andamento',
      n: data.os_em_andamento,
      c: 'var(--blue)',
      tone: 'progress',
      v: parseFloat(fatStatus.em_andamento ?? '0') || 0,
    },
    {
      l: 'Aguardando peça',
      n: data.os_aguardando,
      c: 'var(--accent)',
      tone: 'warn',
      v: parseFloat(fatStatus.aguardando ?? '0') || 0,
    },
    {
      l: 'Concluída',
      n: data.os_concluidas_mes,
      c: 'var(--green)',
      tone: 'success',
      v: parseFloat(fatStatus.concluida ?? '0') || 0,
    },
  ]
  const maxPipe = Math.max(...pipeline.map((p) => p.n), 1)

  const today = fmtDateBR(new Date(), 'long')

  return (
    <PageShell title="Dashboard" subtitle={`Pulso da oficina · ${today}`}>

      <section className="ops-strip" aria-label="Prioridades da oficina">
        <div className="ops-strip__summary">
          <div className="ops-strip__eyebrow">Hoje na oficina</div>
          <h2 className="ops-strip__title">Priorize o que bloqueia atendimento, peça e cobrança.</h2>
        </div>
        <div className="ops-strip__items">
          <Link href="/os" className="ops-strip__item">
            <span>Abertas</span>
            <strong>{osAtivas}</strong>
            <small>OS ativas</small>
          </Link>
          <Link href="/os" className="ops-strip__item">
            <span>Aguardando peça</span>
            <strong>{data.os_aguardando}</strong>
            <small>bloqueadas</small>
          </Link>
          <Link href="/clientes" className="ops-strip__item">
            <span>Retornos</span>
            <strong>{dedupedRetornos.length}</strong>
            <small>no radar</small>
          </Link>
          <Link href="/caixa" className="ops-strip__item">
            <span>Receita</span>
            <strong>{fmtBRshort(mesAtual)}</strong>
            <small>{mesNome}</small>
          </Link>
        </div>
      </section>

      <div className="kpi-grid mb-4">
        {kpis.map((k, i) => (
          <MetricCard
            key={i}
            label={k.label}
            value={k.value}
            delta={k.deltaText ? { value: k.deltaText, direction: k.deltaDir } : undefined}
            spark={k.spark}
            sparkColor={k.sparkColor}
            source={k.source}
            href={k.href}
            ariaLabel={`${k.label}: ${k.value} — abrir`}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-4">
        {/* Faturamento por dia */}
        <div className="card">
          <div className="card__head">
            <div>
              <div className="card__title">Faturamento por dia</div>
              <div className="card__sub">
                Últimos 14 dias · {fmtBR(dailyFaturamento.reduce((s, v) => s + v, 0))} acumulado
              </div>
            </div>
          </div>
          <div className="card__body">
            {dailyFaturamento.every((v) => v === 0) ? (
              <EmptyState
                inline
                icon={EmptyIcon.activity}
                title="Sem faturamento ainda"
                description="Quando uma OS for paga, ela aparece aqui."
              />
            ) : (
              <BarChart values={dailyFaturamento} dates={data.faturamento_por_dia.map(([d]) => d)} />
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
                className={
                  'flex items-center gap-3 py-2 ' +
                  (i < pipeline.length - 1 ? 'border-b border-line-soft' : '')
                }
              >
                <div className="w-32 shrink-0">
                  <StatusDot tone={s.tone}>{s.l}</StatusDot>
                </div>
                <div className="flex-1 min-w-[40px] h-1 bg-ink-2 rounded-sm overflow-hidden">
                  <div
                    className="h-full"
                    style={{ width: (s.n / maxPipe) * 100 + '%', background: s.c }}
                  />
                </div>
                <span className="num text-micro text-ink-7 w-6 text-right">{s.n}</span>
                <span className="num text-caption font-semibold text-ink-11 w-20 text-right">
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
          <div className="card__body p-0">
            {dedupedRetornos.length === 0 ? (
              <div className="px-[18px] pt-2 pb-[18px]">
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
                  className={
                    'flex items-center gap-3 px-[18px] py-2.5 ' +
                    (i < dedupedRetornos.length - 1 ? 'border-b border-line-soft' : '')
                  }
                >
                  <Avatar name={r.cliente_nome} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="text-caption font-semibold text-ink-12 truncate">
                      {r.cliente_nome}
                    </div>
                    <div className="text-micro text-ink-7 truncate">
                      {r.veiculo_descricao}
                    </div>
                  </div>
                  <span
                    className={
                      'num text-micro font-semibold shrink-0 ' +
                      (r.dias_restantes <= 30 ? 'text-orange' : 'text-ink-7')
                    }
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
              <div className="flex flex-col gap-2.5">
                <p className="text-caption text-ink-7">
                  O histórico de ações fica com o administrador. Atalhos
                  rápidos:
                </p>
                <div className="flex gap-2 flex-wrap">
                  <Link href="/os/novo" className="btn btn--ghost btn--sm">
                    Nova OS
                  </Link>
                  <Link href="/agenda" className="btn btn--ghost btn--sm">
                    Agenda
                  </Link>
                  <Link href="/chat" className="btn btn--ghost btn--sm">
                    Conversas
                  </Link>
                </div>
              </div>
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
                      {e.kind === 'acesso' && Icon.check(10)}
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
          <div className="card__body p-0">
            {data.comissoes_mes.map((c, i) => (
              <div
                key={c.mecanico_id}
                className={
                  'flex items-center gap-3 px-[18px] py-2.5 ' +
                  (i < data.comissoes_mes.length - 1 ? 'border-b border-line-soft' : '')
                }
              >
                <Avatar name={c.mecanico_nome} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="text-body font-semibold text-ink-12 truncate">
                    {c.mecanico_nome}
                  </div>
                  <div className="text-micro text-ink-7 truncate">
                    {c.total_os} OS · M.O. {fmtBRshort(Number(c.total_mao_obra))}
                  </div>
                </div>
                <span className="num text-micro font-semibold text-ink-7 w-14 text-right shrink-0">
                  {Number(c.comissao_pct).toFixed(0)}%
                </span>
                <span className="num text-body font-bold text-ink-12 min-w-[90px] text-right shrink-0">
                  {fmtBR(Number(c.comissao_valor))}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </PageShell>
  )
}

function BarChart({ values, dates }: { values: number[]; dates: string[] }) {
  const max = Math.max(...values, 1)
  const fmtMoeda = (n: number) =>
    n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  return (
    <>
      {/* Accessible data fallback — the bars are decorative for SR users */}
      <table className="sr-only">
        <caption>
          Faturamento diário dos últimos {values.length} dias
        </caption>
        <thead>
          <tr>
            <th scope="col">Dia</th>
            <th scope="col">Faturamento</th>
          </tr>
        </thead>
        <tbody>
          {values.map((v, i) => (
            <tr key={i}>
              <td>{dates[i]}</td>
              <td>{fmtMoeda(v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-end gap-1.5 h-40" aria-hidden="true">
      {values.map((v, i) => {
        const h = max > 0 ? (v / max) * 100 : 0
        const isToday = i === values.length - 1
        const day = dates[i]?.split('-').slice(-1)[0] ?? ''
        return (
          <div
            key={i}
            className="flex-1 flex flex-col items-center gap-1"
            title={`${dates[i]}: ${v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`}
          >
            <div
              className={
                'w-full rounded-t-md transition-all ' +
                (isToday ? 'bg-ink-12 ring-1 ring-ink-12/15' : 'bg-ink-3')
              }
              style={{ height: Math.max(h, v > 0 ? 4 : 0) + '%' }}
            />
            <div className="num text-meta text-ink-6">{day}</div>
          </div>
        )
      })}
      </div>
    </>
  )
}
