import type { LembreteResponse } from '@/lib/types'

interface LembreteListProps {
  lembretes: LembreteResponse[]
  onCancel: (id: string) => Promise<void>
}

interface StatusVisual {
  label: string
  cls: string
  dotCls: string
}

function statusVisual(l: LembreteResponse): StatusVisual {
  if (l.cancelado) {
    return {
      label: 'Cancelado',
      cls: 'bg-ink-2 text-ink-7',
      dotCls: 'bg-ink-6',
    }
  }
  if (l.enviado) {
    return {
      label: 'Enviado',
      cls: 'bg-green-soft text-green-deep',
      dotCls: 'bg-green',
    }
  }
  return {
    label: 'Pendente',
    cls: 'bg-accent-soft text-ink-12',
    dotCls: 'bg-accent',
  }
}

export function LembreteList({ lembretes, onCancel }: LembreteListProps) {
  if (lembretes.length === 0) return null

  return (
    <ul className="divide-y divide-line-soft">
      {lembretes.map((l) => {
        const v = statusVisual(l)
        const cancellable = !l.enviado && !l.cancelado
        return (
          <li
            key={l.id}
            data-testid="lembrete-row"
            className="flex items-center justify-between gap-3 py-2.5"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="num text-body font-semibold text-ink-12 tabular-nums w-12">
                {l.dias}d
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-mk-pill text-meta font-medium ${v.cls}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${v.dotCls}`} aria-hidden />
                {v.label}
              </span>
            </div>
            {cancellable && (
              <button
                onClick={() => onCancel(l.id)}
                className="h-control-sm px-2.5 text-micro font-medium text-ink-9 rounded-md border border-line bg-surface hover:border-red hover:text-red transition-colors"
              >
                Cancelar
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
