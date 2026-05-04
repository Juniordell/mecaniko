import type { ItemOS } from '@/lib/types'

interface ItemRowProps {
  item: ItemOS
  onEdit: (item: ItemOS) => void
  onDelete: (id: string) => void
  editable: boolean
}

export function ItemRow({ item, onEdit, onDelete, editable }: ItemRowProps) {
  return (
    <div className="flex items-center gap-2 text-sm bg-white/5 rounded p-3">
      <span className="flex-1 min-w-0 truncate">{item.descricao}</span>
      <span className="text-yellow shrink-0">{item.valor_total}</span>
      {editable && (
        <>
          <button
            onClick={() => onEdit(item)}
            aria-label="Editar"
            className="shrink-0 px-3 py-1.5 rounded bg-white/10 text-offwhite/80 text-xs active:bg-white/20"
          >
            Editar
          </button>
          <button
            onClick={() => onDelete(item.id)}
            aria-label="Excluir"
            className="shrink-0 px-3 py-1.5 rounded bg-red-900/40 text-red-400 text-xs active:bg-red-900/60"
          >
            Excluir
          </button>
        </>
      )}
    </div>
  )
}
