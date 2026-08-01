'use client'

import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
  type Announcements,
} from '@dnd-kit/core'
import type { OrdemServico, OSStatus } from '@/lib/types'
import { OSKanbanCard } from './OSKanbanCard'
import { fmtBRshort } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import { useToast } from '@/components/primitives/Toast'
import { mutateOSList } from '@/lib/cache'
import { enviarAprovacao, iniciarOS, concluirOS } from '@/lib/api'
import {
  KANBAN_COLUMNS,
  kanbanTransition,
  type KanbanColumnId,
  type KanbanAction,
} from '@/lib/os-format'

interface KanbanBoardProps {
  orders: OrdemServico[]
  onOpen?: (os: OrdemServico) => void
  activeId?: string | null
}

const ACTION_FN: Record<KanbanAction, (id: string) => Promise<unknown>> = {
  enviar: enviarAprovacao,
  iniciar: iniciarOS,
  concluir: concluirOS,
}

function DraggableCard({
  os,
  onOpen,
  isActive,
}: {
  os: OrdemServico
  onOpen?: (o: OrdemServico) => void
  isActive?: boolean
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: os.id,
    data: { status: os.status },
  })
  const style: CSSProperties = isDragging ? { opacity: 0.4 } : {}
  return (
    <OSKanbanCard
      os={os}
      onOpen={onOpen}
      isActive={isActive}
      isDragging={isDragging}
      dragRef={setNodeRef}
      dragHandleProps={{ ...attributes, ...listeners }}
      style={style}
    />
  )
}

function Column({
  id,
  label,
  tone,
  count,
  total,
  showAdd,
  children,
}: {
  id: KanbanColumnId
  label: string
  tone: string
  count: number
  total: number
  showAdd: boolean
  children: ReactNode
}) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div ref={setNodeRef} className={'column' + (isOver ? ' is-over' : '')}>
      <div className="column__head">
        <span className={'column__dot mk-dot--' + tone} aria-hidden="true" />
        <span className="column__title">{label}</span>
        <span className="column__count">{count}</span>
        <span className="column__sum">{fmtBRshort(total)}</span>
        {showAdd && (
          <Link
            href="/os/novo"
            className="column__add"
            aria-label="Nova OS (rascunho)"
            title="Nova OS"
          >
            <Icon name="plus" size={14} />
          </Link>
        )}
      </div>
      <div className="column__body">
        {children}
        {count === 0 && (
          <div className="text-center text-micro text-ink-7 py-6 px-3">
            Nenhuma OS nesta etapa
          </div>
        )}
      </div>
    </div>
  )
}

export function KanbanBoard({ orders, onOpen, activeId }: KanbanBoardProps) {
  const toast = useToast()
  // Optimistic status overrides while a transition is in flight.
  const [override, setOverride] = useState<Record<string, OSStatus>>({})
  const [dragging, setDragging] = useState<OrdemServico | null>(null)

  const sensors = useSensors(
    // distance:8 so a plain click still opens the drawer instead of dragging.
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  )

  const effective = useMemo(
    () => orders.map((o) => ({ o, status: override[o.id] ?? o.status })),
    [orders, override],
  )
  const ordersById = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders])

  function handleDragStart(e: DragStartEvent) {
    setDragging(ordersById.get(e.active.id as string) ?? null)
  }

  function clearOverride(osId: string) {
    setOverride((m) => {
      const next = { ...m }
      delete next[osId]
      return next
    })
  }

  function handleDragEnd(e: DragEndEvent) {
    setDragging(null)
    const overId = e.over?.id as KanbanColumnId | undefined
    const osId = e.active.id as string
    if (!overId) return
    const os = ordersById.get(osId)
    if (!os) return
    const status = override[osId] ?? os.status
    const t = kanbanTransition(status, overId)
    if (!t.ok) {
      if (t.reason) toast.error(t.reason)
      return
    }
    setOverride((m) => ({ ...m, [osId]: t.optimisticStatus }))
    ACTION_FN[t.action](osId)
      .then(() => mutateOSList())
      .then(() => clearOverride(osId))
      .catch(() => {
        clearOverride(osId)
        toast.error('Não deu pra mover a OS. Tente de novo.')
      })
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Pegou a OS ${ordersById.get(active.id as string)?.numero ?? ''}.`,
    onDragOver: ({ over }) => {
      const col = KANBAN_COLUMNS.find((c) => c.id === over?.id)
      return col ? `Sobre a coluna ${col.label}.` : 'Fora das colunas.'
    },
    onDragEnd: ({ over }) => {
      const col = KANBAN_COLUMNS.find((c) => c.id === over?.id)
      return col ? `Soltou na coluna ${col.label}.` : 'Soltou fora; nada mudou.'
    },
    onDragCancel: () => 'Movimento cancelado.',
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDragging(null)}
      accessibility={{ announcements }}
    >
      <div className="board">
        {KANBAN_COLUMNS.map((col) => {
          const colCards = effective.filter((e) => col.statuses.includes(e.status))
          const total = colCards.reduce((s, e) => s + Number(e.o.total), 0)
          return (
            <Column
              key={col.id}
              id={col.id}
              label={col.label}
              tone={col.tone}
              count={colCards.length}
              total={total}
              showAdd={col.id === 'rascunho'}
            >
              {colCards.map(({ o }) => (
                <DraggableCard
                  key={o.id}
                  os={o}
                  onOpen={onOpen}
                  isActive={activeId === o.id}
                />
              ))}
            </Column>
          )
        })}
      </div>
      <DragOverlay>
        {dragging ? <OSKanbanCard os={dragging} /> : null}
      </DragOverlay>
    </DndContext>
  )
}
