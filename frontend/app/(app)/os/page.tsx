'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { OrdemServico, OSStatus } from '@/lib/types'
import { useOSList } from '@/lib/cache'
import { OSCard } from '@/components/os/OSCard'
import { SkeletonBoard, SkeletonList } from '@/components/primitives/Skeleton'
import { KanbanBoard } from '@/components/os/KanbanBoard'
import { OSDrawer } from '@/components/os/OSDrawer'
import { OnboardingChecklist } from '@/components/onboarding/OnboardingChecklist'
import { Icon, StatusBadge, fmtBR, fmtBRshort } from '@/components/primitives/Design'
import { priorityFor, priorityColor } from '@/lib/os-format'

const VIEW_KEY = 'mecaniko_os_view'
type View = 'board' | 'list'

export default function OSListPage() {
  const { data: orders = [], isLoading, error: loadError } = useOSList()
  const loading = isLoading
  const error = loadError ? String(loadError) : null
  const [view, setView] = useState<View>('board')
  const [search, setSearch] = useState('')
  const [drawerOS, setDrawerOS] = useState<OrdemServico | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(VIEW_KEY)
      if (saved === 'board' || saved === 'list') {
        setView(saved)
      } else {
        const isDesktop = window.matchMedia('(min-width: 768px)').matches
        setView(isDesktop ? 'board' : 'list')
      }
    }
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(VIEW_KEY, view)
    }
  }, [view])

  const matchesSearch = (o: OrdemServico) => {
    if (!search.trim()) return true
    const q = search.toLowerCase().trim()
    return (
      o.numero.toLowerCase().includes(q) ||
      (o.cliente_nome ?? '').toLowerCase().includes(q) ||
      (o.veiculo_placa ?? '').toLowerCase().replace('-', '').includes(q.replace('-', '')) ||
      (o.descricao_estruturada ?? '').toLowerCase().includes(q)
    )
  }

  const filtered = orders.filter(matchesSearch)
  const ativos = filtered.filter(
    (o) => o.status === 'rascunho' || o.status === 'em_andamento' || o.status === 'aguardando_aprovacao' || o.status === 'aprovada',
  )
  const concluidos = filtered.filter((o) => o.status === 'concluida' || o.status === 'pago')

  const totalAberto = ativos.reduce((s, o) => s + Number(o.total), 0)
  const totalSemana = concluidos.reduce((s, o) => s + Number(o.total), 0)
  const ticketMedio = ativos.length > 0 ? totalAberto / ativos.length : 0

  return (
    <div className="board-wrap">
      <OnboardingChecklist />
      {/* HERO */}
      <div className="board-hero">
        <div className="flex-1 min-w-0">
          <div className="board-hero__title-row">
            <h1>Workflow</h1>
            <span className="board-hero__pill">
              {Icon.flag(11)} Pipeline padrão
            </span>
            <span className="board-hero__pill bg-green-soft text-green-deep">
              <span className="w-1.5 h-1.5 rounded-full bg-green" aria-hidden />
              {ativos.length} ativas
            </span>
          </div>
          <div className="metric-strip">
            <div className="metric">
              <div className="metric__label">Em aberto</div>
              <div className="metric__value">{fmtBRshort(totalAberto)}</div>
              <div className="metric__sub">
                {ativos.length} OS · ticket {fmtBRshort(Math.round(ticketMedio))}
              </div>
            </div>
            <div className="metric">
              <div className="metric__label">Concluído · semana</div>
              <div className="metric__value">{fmtBRshort(totalSemana)}</div>
              <div className="metric__sub">{concluidos.length} OS finalizadas</div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="seg">
            <button
              type="button"
              className={view === 'board' ? 'is-active' : ''}
              onClick={() => setView('board')}
            >
              {Icon.board(12)} Board
            </button>
            <button
              type="button"
              className={view === 'list' ? 'is-active' : ''}
              onClick={() => setView('list')}
            >
              {Icon.list(12)} Lista
            </button>
          </div>
          <Link href="/os/novo" className="btn btn--primary btn--sm">
            {Icon.plus(12)} Nova OS
          </Link>
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="board-toolbar">
        <div className="inline-flex items-center gap-2 h-7 px-2.5 bg-surface border border-line rounded-md text-caption text-ink-7 shadow-xs min-w-[200px] max-w-[360px]">
          <span className="flex shrink-0" aria-hidden>
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
              <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4" />
              <line
                x1="9.2"
                y1="9.2"
                x2="12"
                y2="12"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Buscar OS, cliente, placa…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar OS, cliente ou placa"
            className="flex-1 min-w-0 border-0 bg-transparent outline-none text-caption text-ink-11 font-sans"
          />
        </div>
        <div className="flex-1" />
        <span className="hidden md:inline-flex items-center gap-1.5 text-micro text-ink-6">
          <span className="w-1.5 h-1.5 rounded-full bg-green shadow-[0_0_0_3px_rgba(22,163,74,0.15)]" aria-hidden />
          Sincronizado
        </span>
      </div>

      {/* CONTENT */}
      {loading && view === 'board' && <SkeletonBoard />}
      {loading && view === 'list' && (
        <div className="p-4">
          <SkeletonList rows={6} cols={5} />
        </div>
      )}
      {error && (
        <div className="p-6 text-caption text-red" role="alert" aria-live="polite">
          Erro: {error}
        </div>
      )}

      {!loading && !error && view === 'board' && (
        <KanbanBoard
          orders={filtered}
          onOpen={(os) => setDrawerOS(os)}
          activeId={drawerOS?.id ?? null}
        />
      )}

      <OSDrawer
        osId={drawerOS?.id ?? null}
        initial={drawerOS}
        onClose={() => setDrawerOS(null)}
      />

      {!loading && !error && view === 'list' && (
        <div className="p-4 overflow-auto">
          {filtered.length === 0 ? (
            <div className="empty">Nenhuma OS encontrada.</div>
          ) : (
            <>
              {/* Desktop list — matches design ListView (cliente, serviço+tags, status, equipe, prioridade, valor) */}
              <div className="list hidden md:block">
                <div
                  className="list__row list__row--head"
                  style={{ gridTemplateColumns: '90px 1.4fr 1.6fr 130px 90px 70px 100px' }}
                >
                  <span>OS</span>
                  <span>Cliente · veículo</span>
                  <span>Serviço</span>
                  <span>Status</span>
                  <span>Mecânico</span>
                  <span className="text-center">Prioridade</span>
                  <span className="text-right">Valor</span>
                </div>
                {filtered.map((o) => {
                  const priority = priorityFor(o.status)
                  const colorVar = priorityColor(priority)
                  return (
                    <Link
                      key={o.id}
                      href={`/os/${o.id}`}
                      className="list__row cursor-pointer"
                      style={{ gridTemplateColumns: '90px 1.4fr 1.6fr 130px 90px 70px 100px' }}
                    >
                      <span className="num text-caption font-semibold text-ink-9">
                        {o.numero}
                      </span>
                      <span>
                        <div className="text-body font-semibold text-ink-12">
                          {o.cliente_nome ?? '—'}
                        </div>
                        <div className="text-micro text-ink-7">
                          {[o.veiculo_marca, o.veiculo_modelo, o.veiculo_ano]
                            .filter(Boolean)
                            .join(' ')}{' '}
                          · <span className="num">{o.veiculo_placa ?? ''}</span>
                        </div>
                      </span>
                      <span className="text-caption text-ink-10">
                        <div className="font-medium">{o.descricao_estruturada ?? '—'}</div>
                        {o.tipo_servico && (
                          <div className="flex gap-1 mt-1">
                            <span className="tag tag--mute">
                              {o.tipo_servico.replace(/_/g, ' ')}
                            </span>
                          </div>
                        )}
                      </span>
                      <span>
                        <StatusBadge status={o.status} />
                      </span>
                      <span className="text-caption text-ink-9">
                        {o.mecanico_nome ? (
                          <div className="avatar-stack">
                            <div className={'avatar avatar--xs ' + (o.mecanico_nome ? 't-' + ((o.mecanico_nome.length + o.mecanico_nome.charCodeAt(0)) % 7 + 1) : 't-1')}>
                              {o.mecanico_nome.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                            </div>
                          </div>
                        ) : (
                          <span className="text-ink-6">—</span>
                        )}
                      </span>
                      <span className="text-center">
                        <span
                          aria-label={`Prioridade ${priority}`}
                          className="inline-block w-2 h-2 rounded-full"
                          style={{ background: colorVar }}
                        />
                      </span>
                      <span className="num text-body font-semibold text-ink-12 text-right">
                        {fmtBR(Number(o.total))}
                      </span>
                    </Link>
                  )
                })}
              </div>

              {/* Mobile cards */}
              <div className="md:hidden flex flex-col gap-2">
                {filtered.map((os) => (
                  <Link key={os.id} href={`/os/${os.id}`}>
                    <OSCard os={os} />
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
