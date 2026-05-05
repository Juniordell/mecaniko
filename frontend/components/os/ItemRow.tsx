import type { ItemOS } from '@/lib/types'

interface ItemRowProps {
  item: ItemOS
  onEdit: (item: ItemOS) => void
  onDelete: (id: string) => void
  editable: boolean
}

const TIPO_LABEL: Record<string, string> = {
  mao_obra: 'M.O.',
  peca: 'Peça',
}

export function ItemRow({ item, onEdit, onDelete, editable }: ItemRowProps) {
  return (
    <div className="flex items-center gap-2 text-[13px] bg-surface border border-line-soft rounded-md px-3 py-2.5">
      <span className="shrink-0 text-[11px] font-semibold text-mute bg-surface-2 border border-line-soft rounded px-1.5 py-0.5">
        {TIPO_LABEL[item.tipo] ?? item.tipo}
      </span>
      <span className="flex-1 min-w-0 truncate text-gunmetal">{item.descricao}</span>
      <span className="font-mono text-[13px] font-semibold text-gunmetal shrink-0">
        R$ {Number(item.valor_total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
      </span>
      {editable && (
        <>
          <button
            onClick={() => onEdit(item)}
            aria-label="Editar"
            className="shrink-0 px-2.5 py-1 rounded-md border border-line bg-surface text-body text-xs hover:border-gunmetal hover:text-gunmetal transition-colors"
          >
            Editar
          </button>
          <button
            onClick={() => onDelete(item.id)}
            aria-label="Excluir"
            className="shrink-0 px-2.5 py-1 rounded-md bg-red-50 border border-red-200 text-red text-xs hover:bg-red-100 transition-colors"
          >
            Excluir
          </button>
        </>
      )}
    </div>
  )
}
