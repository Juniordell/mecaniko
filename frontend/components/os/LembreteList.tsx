import type { LembreteResponse } from '@/lib/types'

interface LembreteListProps {
  lembretes: LembreteResponse[]
  onCancel: (id: string) => Promise<void>
}

function statusLabel(l: LembreteResponse): string {
  if (l.cancelado) return 'Cancelado'
  if (l.enviado) return 'Enviado'
  return 'Pendente'
}

function statusColor(l: LembreteResponse): string {
  if (l.cancelado) return 'text-offwhite/40'
  if (l.enviado) return 'text-yellow'
  return 'text-offwhite/70'
}

export function LembreteList({ lembretes, onCancel }: LembreteListProps) {
  if (lembretes.length === 0) return null

  return (
    <ul className="space-y-2">
      {lembretes.map((l) => (
        <li key={l.id} data-testid="lembrete-row" className="flex items-center justify-between rounded-lg bg-gunmetal/60 px-4 py-3 text-sm">
          <div className="space-y-0.5">
            <p className="text-offwhite font-medium">{l.dias} dias</p>
            <p className={statusColor(l)}>{statusLabel(l)}</p>
          </div>
          {!l.enviado && !l.cancelado && (
            <button
              onClick={() => onCancel(l.id)}
              className="text-xs text-offwhite/50 hover:text-offwhite underline"
            >
              Cancelar
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
