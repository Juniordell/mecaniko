'use client'

import Link from 'next/link'
import type { OrdemServico, OSStatus } from '@/lib/types'
import { OSKanbanCard } from './OSKanbanCard'

interface KanbanBoardProps {
  orders: OrdemServico[]
}

const COLUMNS: { label: string; statuses: OSStatus[]; color: string }[] = [
  { label: 'Rascunho', statuses: ['rascunho'], color: '#6B7280' },
  { label: 'Em andamento', statuses: ['em_andamento', 'aprovada'], color: '#2A6FB7' },
  { label: 'Aguardando peça', statuses: ['aguardando_aprovacao'], color: '#B7852A' },
  { label: 'Concluída', statuses: ['concluida', 'pago'], color: '#1E9E5E' },
]

export function KanbanBoard({ orders }: KanbanBoardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-2 md:mt-0 md:h-full">
      {COLUMNS.map((col) => {
        const colOrders = orders.filter((o) => col.statuses.includes(o.status))
        return (
          <div key={col.label} className="flex flex-col min-w-0 md:min-h-0">
            {/* Column header */}
            <div className="flex items-center justify-between px-1 py-2 mb-3 md:shrink-0">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: col.color }}
                />
                <span className="text-[11px] font-bold text-gunmetal uppercase tracking-widest">
                  {col.label}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-mute bg-surface-2 px-2 py-0.5 rounded-full">
                {colOrders.length}
              </span>
            </div>

            {/* Cards — scrolls independently on desktop */}
            <div className="space-y-3 min-h-[100px] md:flex-1 md:min-h-0 md:overflow-y-auto md:pr-1 md:pb-4 md:-mr-1 kanban-column-scroll">
              {colOrders.map((os) => (
                <Link key={os.id} href={`/os/${os.id}`} className="block">
                  <OSKanbanCard os={os} />
                </Link>
              ))}
              {colOrders.length === 0 && (
                <div className="rounded-xl border border-dashed border-line-soft py-10 text-center">
                  <p className="text-[12px] text-faint">Nenhuma OS</p>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
