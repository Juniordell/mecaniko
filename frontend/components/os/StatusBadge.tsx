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
  rascunho: 'bg-gray-700 text-gray-200',
  aguardando_aprovacao: 'bg-yellow-800 text-yellow-200',
  aprovada: 'bg-green-800 text-green-200',
  em_andamento: 'bg-blue-800 text-blue-200',
  concluida: 'bg-purple-800 text-purple-200',
  pago: 'bg-green-900 text-green-200',
  cancelada: 'bg-red-900 text-red-200',
}

export function StatusBadge({ status }: { status: OSStatus }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${COLORS[status]}`}>
      {LABELS[status]}
    </span>
  )
}
