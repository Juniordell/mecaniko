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
      <div className="w-8 h-8 rounded-full bg-gunmetal text-white flex items-center justify-center text-[11px] font-semibold flex-shrink-0">
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-gunmetal truncate">{cliente.nome}</p>
        <p className="text-[12px] text-body font-mono">{fmtPhone(cliente.telefone)}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-[13px] font-mono font-semibold text-gunmetal">{cliente.total_gasto}</p>
        <p className="text-[11px] text-mute">{cliente.total_os} OS</p>
        <p className="text-[11px] text-mute">{cliente.ultima_visita ?? 'Nunca'}</p>
      </div>
    </div>
  )
}
