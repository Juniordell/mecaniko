export type { ClienteListItem } from '@/lib/types'
import type { ClienteListItem } from '@/lib/types'
import { fmtPhone } from '@/components/primitives/Design'

interface ClienteCardProps {
  cliente: ClienteListItem
}

export function ClienteCard({ cliente }: ClienteCardProps) {
  const initials = cliente.nome.split(' ').map((p) => p[0]).slice(0, 2).join('')
  return (
    <div className="bg-surface border border-line rounded-lg p-4 hover:bg-bg transition-colors flex items-center gap-3">
      <div className="w-8 h-control rounded-full bg-ink-12 text-white flex items-center justify-center text-micro font-semibold flex-shrink-0">
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-body font-semibold text-ink-12 truncate">{cliente.nome}</p>
        <p className="text-caption text-ink-9 font-mono">{fmtPhone(cliente.telefone)}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-body font-mono font-semibold text-ink-12">{cliente.total_gasto}</p>
        <p className="text-micro text-ink-7">{cliente.total_os} OS</p>
        <p className="text-micro text-ink-7">{cliente.ultima_visita ?? 'Nunca'}</p>
      </div>
    </div>
  )
}
