'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { OrdemServico } from '@/lib/types'
import { useOSList } from '@/lib/cache'
import { OSCard } from '@/components/os/OSCard'
import { SkeletonBoard, SkeletonList } from '@/components/primitives/Skeleton'
import { KanbanBoard } from '@/components/os/KanbanBoard'
import { OSDrawer } from '@/components/os/OSDrawer'
import { OnboardingChecklist } from '@/components/onboarding/OnboardingChecklist'
import { StatusBadge, Avatar, fmtBR, fmtBRshort } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { Segmented, SearchInput } from '@/components/primitives/Layout'
import { DataTable, type Column } from '@/components/primitives/DataTable'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { StatusDot, type DotTone } from '@/components/primitives/StatusDot'
import { priorityFor, type Priority } from '@/lib/os-format'

const VIEW_KEY = 'mecaniko_os_view'
type View = 'board' | 'list'

const PRIORITY_DOT: Record<Priority, { tone: DotTone; label: string }> = {
  hi: { tone: 'danger', label: 'Alta' },
  md: { tone: 'warn', label: 'Média' },
  lo: { tone: 'neutral', label: 'Baixa' },
}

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
  const totalConcluido = concluidos.reduce((s, o) => s + Number(o.total), 0)
  // Ticket médio = average value of a CLOSED OS (the real meaning), not the
  // average open value the old code showed.
  const ticketMedio = concluidos.length > 0 ? totalConcluido / concluidos.length : 0

  const columns: Column<OrdemServico>[] = [
    {
      key: 'numero',
      header: 'OS',
      width: '90px',
      render: (o) => (
        <span className="num text-caption font-semibold text-ink-9">{o.numero}</span>
      ),
    },
    {
      key: 'cliente',
      header: 'Cliente · veículo',
      width: '1.4fr',
      render: (o) => (
        <>
          <div className="text-body font-semibold text-ink-12">
            {o.cliente_nome ?? '—'}
          </div>
          <div className="text-micro text-ink-7">
            {[o.veiculo_marca, o.veiculo_modelo, o.veiculo_ano].filter(Boolean).join(' ')}{' '}
            · <span className="num">{o.veiculo_placa ?? ''}</span>
          </div>
        </>
      ),
    },
    {
      key: 'servico',
      header: 'Serviço',
      width: '1.6fr',
      render: (o) => (
        <span className="text-caption text-ink-10">
          <div className="font-medium">{o.descricao_estruturada ?? '—'}</div>
          {o.tipo_servico && (
            <div className="flex gap-1 mt-1">
              <span className="tag tag--mute">{o.tipo_servico.replace(/_/g, ' ')}</span>
            </div>
          )}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '130px',
      render: (o) => <StatusBadge status={o.status} />,
    },
    {
      key: 'mecanico',
      header: 'Mecânico',
      width: '90px',
      render: (o) =>
        o.mecanico_nome ? (
          <div className="avatar-stack">
            <Avatar name={o.mecanico_nome} size="xs" />
          </div>
        ) : (
          <span className="text-ink-6">—</span>
        ),
    },
    {
      key: 'prioridade',
      header: 'Prioridade',
      width: '70px',
      align: 'center',
      render: (o) => {
        const p = PRIORITY_DOT[priorityFor(o.status)]
        return (
          <StatusDot tone={p.tone} srOnlyLabel>
            Prioridade {p.label}
          </StatusDot>
        )
      },
    },
    {
      key: 'valor',
      header: 'Valor',
      width: '100px',
      align: 'right',
      render: (o) => (
        <span className="num text-body font-semibold text-ink-12">
          {fmtBR(Number(o.total))}
        </span>
      ),
    },
  ]

  return (
    <div className="board-wrap">
      <OnboardingChecklist />
      {/* HERO */}
      <div className="board-hero">
        <div className="flex-1 min-w-0">
          <div className="board-hero__title-row">
            <h1>Ordens de Serviço</h1>
            <span className="board-hero__pill bg-green-soft text-green-deep">
              <span className="w-1.5 h-1.5 rounded-full bg-green" aria-hidden />
              {ativos.length} ativas
            </span>
          </div>
          <div className="metric-strip">
            <div className="metric">
              <div className="metric__label">Em aberto</div>
              <div className="metric__value">{fmtBRshort(totalAberto)}</div>
              <div className="metric__sub">{ativos.length} OS em andamento</div>
            </div>
            <div className="metric">
              <div className="metric__label">Concluído</div>
              <div className="metric__value">{fmtBRshort(totalConcluido)}</div>
              <div className="metric__sub">
                {concluidos.length} OS · ticket médio {fmtBRshort(Math.round(ticketMedio))}
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Segmented<View>
            label="Alternar visualização"
            value={view}
            onChange={setView}
            options={[
              { value: 'board', label: <><Icon name="kanban" size={14} /> Board</>, ariaLabel: 'Ver como board' },
              { value: 'list', label: <><Icon name="list" size={14} /> Lista</>, ariaLabel: 'Ver como lista' },
            ]}
          />
          <Link href="/os/novo" className="btn btn--primary btn--sm">
            <Icon name="plus" size={14} /> Nova OS
          </Link>
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="board-toolbar">
        <div className="min-w-[200px] max-w-[360px] w-full md:w-auto">
          <SearchInput
            label="Filtrar OS nesta tela"
            placeholder="Filtrar OS, cliente, placa…"
            value={search}
            onChange={setSearch}
          />
        </div>
        <div className="flex-1" />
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

      {!loading && !error && view === 'board' && filtered.length === 0 && (
        <div className="p-6">
          <EmptyState
            icon={EmptyIcon.wrench}
            title="Nenhuma OS encontrada"
            description={
              search.trim()
                ? 'Nenhum resultado para esse filtro. Tente outro termo.'
                : 'Crie a primeira ordem de serviço pra começar o fluxo.'
            }
            action={
              search.trim() ? undefined : (
                <Link href="/os/novo" className="btn btn--primary btn--sm">
                  <Icon name="plus" size={14} /> Nova OS
                </Link>
              )
            }
          />
        </div>
      )}

      {!loading && !error && view === 'board' && filtered.length > 0 && (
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
          <DataTable<OrdemServico>
            columns={columns}
            rows={filtered}
            getRowKey={(o) => o.id}
            getRowHref={(o) => `/os/${o.id}`}
            renderCard={(o) => <OSCard os={o} />}
            empty={
              <EmptyState
                icon={EmptyIcon.wrench}
                title="Nenhuma OS encontrada"
                description={
                  search.trim()
                    ? 'Nenhum resultado para esse filtro. Tente outro termo.'
                    : 'Crie a primeira ordem de serviço pra começar o fluxo.'
                }
                action={
                  search.trim() ? undefined : (
                    <Link href="/os/novo" className="btn btn--primary btn--sm">
                      <Icon name="plus" size={14} /> Nova OS
                    </Link>
                  )
                }
              />
            }
          />
        </div>
      )}
    </div>
  )
}
