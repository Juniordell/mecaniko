export type { ClienteListItem } from '@/lib/types'
import type { ClienteListItem } from '@/lib/types'

interface ClienteCardProps {
  cliente: ClienteListItem
}

export function ClienteCard({ cliente }: ClienteCardProps) {
  return (
    <div className="bg-gunmetal rounded-lg p-4 space-y-1">
      <p className="font-semibold text-offwhite">{cliente.nome}</p>
      <p className="text-sm text-offwhite/70">{cliente.telefone}</p>
      <p className="text-sm text-offwhite/70">{cliente.total_gasto}</p>
      <div className="flex items-center justify-between text-xs text-offwhite/50">
        <span>{cliente.total_os} OS</span>
        <span>{cliente.ultima_visita ?? 'Nunca'}</span>
      </div>
    </div>
  )
}
