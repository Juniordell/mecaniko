import type { OSStatus } from '@/lib/types'

const LABELS: Record<OSStatus, string> = {
  rascunho: 'Rascunho',
  aguardando_aprovacao: 'Aguardando aprovação',
  aprovada: 'Aprovada',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  pago: 'Pago',
  cancelada: 'Cancelada',
}

const COLORS: Record<OSStatus, string> = {
  rascunho: 'bg-surface-2 text-mute',
  aguardando_aprovacao: 'bg-amber-soft text-[#8A6F1A]',
  aprovada: 'bg-green-soft text-green',
  em_andamento: 'bg-blue-soft text-blue',
  concluida: 'bg-green-soft text-green',
  pago: 'bg-green-soft text-green',
  cancelada: 'bg-red-50 text-red',
}

export function StatusBadge({ status }: { status: OSStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${COLORS[status]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-90" />
      {LABELS[status]}
    </span>
  )
}
