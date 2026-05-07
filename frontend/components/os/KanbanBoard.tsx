'use client'

import type { OrdemServico, OSStatus } from '@/lib/types'
import { OSKanbanCard } from './OSKanbanCard'
import { Icon, fmtBRshort } from '@/components/primitives/Design'

interface KanbanBoardProps {
  orders: OrdemServico[]
  onOpen?: (os: OrdemServico) => void
  activeId?: string | null
}

const COLUMNS: { label: string; statuses: OSStatus[]; dot: string }[] = [
  { label: 'Rascunho', statuses: ['rascunho'], dot: 'var(--ink-5)' },
  { label: 'Em andamento', statuses: ['em_andamento', 'aprovada'], dot: 'var(--blue)' },
  { label: 'Aguardando peça', statuses: ['aguardando_aprovacao'], dot: 'var(--accent)' },
  { label: 'Concluída', statuses: ['concluida', 'pago'], dot: 'var(--green)' },
]

export function KanbanBoard({ orders, onOpen, activeId }: KanbanBoardProps) {
  return (
    <div className="board">
      {COLUMNS.map((col) => {
        const colOrders = orders.filter((o) => col.statuses.includes(o.status))
        const total = colOrders.reduce((s, o) => s + Number(o.total), 0)
        return (
          <div key={col.label} className="column">
            <div className="column__head">
              <span className="column__dot" style={{ background: col.dot }} />
              <span className="column__title">{col.label}</span>
              <span className="column__count">{colOrders.length}</span>
              <span className="column__sum">{fmtBRshort(total)}</span>
              <button
                className="column__add"
                aria-label={`Adicionar OS em ${col.label}`}
                title="Adicionar"
              >
                {Icon.plus(11)}
              </button>
            </div>
            <div className="column__body">
              {colOrders.map((os) => (
                <OSKanbanCard
                  key={os.id}
                  os={os}
                  onOpen={onOpen}
                  isActive={activeId === os.id}
                />
              ))}
              {colOrders.length === 0 && (
                <div
                  style={{
                    padding: '24px 12px',
                    textAlign: 'center',
                    fontSize: 11.5,
                    color: 'var(--ink-6)',
                  }}
                >
                  Nenhuma OS nesta etapa
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
