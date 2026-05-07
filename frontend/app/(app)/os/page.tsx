'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { OrdemServico, OSStatus } from '@/lib/types'
import { getOSList } from '@/lib/api'
import { OSCard } from '@/components/os/OSCard'
import { Spinner } from '@/components/primitives/Spinner'
import { SkeletonBoard, SkeletonList } from '@/components/primitives/Skeleton'
import { KanbanBoard } from '@/components/os/KanbanBoard'
import { OSDrawer } from '@/components/os/OSDrawer'
import { Icon, StatusBadgeNew, fmtBR, fmtBRshort } from '@/components/primitives/Design'

const VIEW_KEY = 'mecaniko_os_view'
type View = 'board' | 'list'

export default function OSListPage() {
  const [orders, setOrders] = useState<OrdemServico[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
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

  useEffect(() => {
    getOSList()
      .then(setOrders)
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false))
  }, [])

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
      {/* HERO */}
      <div className="board-hero">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="board-hero__title-row">
            <h1>Workflow</h1>
            <span className="board-hero__pill">
              {Icon.flag(11)} Pipeline padrão
            </span>
            <span
              className="board-hero__pill"
              style={{ background: 'var(--green-soft)', color: 'var(--green-deep)' }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: 'var(--green)',
                }}
              />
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
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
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
          <Link href="/os/novo" className="btn btn--accent">
            {Icon.plus(13)} Nova OS
          </Link>
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="board-toolbar">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            height: 28,
            padding: '0 10px',
            background: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: 6,
            fontSize: 12,
            color: 'var(--ink-7)',
            minWidth: 200,
            maxWidth: 360,
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          <span style={{ display: 'flex' }}>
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
            style={{
              flex: 1,
              border: 0,
              background: 'transparent',
              outline: 'none',
              color: 'var(--ink-11)',
              fontSize: 12,
              fontFamily: 'inherit',
              minWidth: 0,
            }}
          />
        </div>
        <button className="chip">{Icon.flag(11)} Prioridade</button>
        <button className="chip" style={{ color: 'var(--ink-7)' }}>
          {Icon.plus(11)} Filtro
        </button>
        <div style={{ flex: 1 }} />
        <span
          className="hidden md:inline-flex"
          style={{
            fontSize: 11.5,
            color: 'var(--ink-6)',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: 'var(--green)',
              boxShadow: '0 0 0 3px rgba(22,163,74,0.15)',
            }}
          />
          Sincronizado
        </span>
      </div>

      {/* CONTENT */}
      {loading && view === 'board' && <SkeletonBoard />}
      {loading && view === 'list' && (
        <div style={{ padding: 16 }}>
          <SkeletonList rows={6} cols={5} />
        </div>
      )}
      {error && (
        <div style={{ padding: 24, color: 'var(--red)', fontSize: 13 }}>Erro: {error}</div>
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
        <div style={{ padding: 16, overflow: 'auto' }}>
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
                  <span style={{ textAlign: 'center' }}>Prioridade</span>
                  <span style={{ textAlign: 'right' }}>Valor</span>
                </div>
                {filtered.map((o) => {
                  const priority =
                    o.status === 'aguardando_aprovacao'
                      ? 'hi'
                      : o.status === 'em_andamento'
                      ? 'md'
                      : 'lo'
                  const priorityColor =
                    priority === 'hi'
                      ? 'var(--red)'
                      : priority === 'md'
                      ? 'var(--accent)'
                      : 'var(--ink-4)'
                  return (
                    <Link
                      key={o.id}
                      href={`/os/${o.id}`}
                      className="list__row"
                      style={{
                        gridTemplateColumns: '90px 1.4fr 1.6fr 130px 90px 70px 100px',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        className="num"
                        style={{ fontSize: 12.5, color: 'var(--ink-9)', fontWeight: 600 }}
                      >
                        {o.numero}
                      </span>
                      <span>
                        <div style={{ fontSize: 13, color: 'var(--ink-12)', fontWeight: 600 }}>
                          {o.cliente_nome ?? '—'}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-7)' }}>
                          {[o.veiculo_marca, o.veiculo_modelo, o.veiculo_ano]
                            .filter(Boolean)
                            .join(' ')}{' '}
                          · <span className="num">{o.veiculo_placa ?? ''}</span>
                        </div>
                      </span>
                      <span style={{ fontSize: 12.5, color: 'var(--ink-10)' }}>
                        <div style={{ fontWeight: 500 }}>{o.descricao_estruturada ?? '—'}</div>
                        {o.tipo_servico && (
                          <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                            <span className="tag tag--mute">
                              {o.tipo_servico.replace(/_/g, ' ')}
                            </span>
                          </div>
                        )}
                      </span>
                      <span>
                        <StatusBadgeNew status={o.status} />
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--ink-9)' }}>
                        {o.mecanico_nome ? (
                          <div className="avatar-stack">
                            <div className={'avatar avatar--xs ' + (o.mecanico_nome ? 't-' + ((o.mecanico_nome.length + o.mecanico_nome.charCodeAt(0)) % 7 + 1) : 't-1')}>
                              {o.mecanico_nome.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--ink-6)' }}>—</span>
                        )}
                      </span>
                      <span style={{ textAlign: 'center' }}>
                        <span
                          aria-label={`Prioridade ${priority}`}
                          style={{
                            display: 'inline-block',
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: priorityColor,
                          }}
                        />
                      </span>
                      <span
                        className="num"
                        style={{
                          fontSize: 13,
                          color: 'var(--ink-12)',
                          fontWeight: 600,
                          textAlign: 'right',
                        }}
                      >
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
