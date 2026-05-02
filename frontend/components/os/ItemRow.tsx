import type { ItemOS } from '@/lib/types'

interface ItemRowProps {
  item: ItemOS
  onEdit: (item: ItemOS) => void
  onDelete: (id: string) => void
  editable: boolean
}

export function ItemRow({ item, onEdit, onDelete, editable }: ItemRowProps) {
  return (
    <div className="flex items-center gap-2 text-sm bg-gunmetal rounded p-2">
      <span className="flex-1">{item.descricao}</span>
      <span>{item.valor_total}</span>
      {editable && (
        <>
          <button onClick={() => onEdit(item)} aria-label="Editar">
            Editar
          </button>
          <button onClick={() => onDelete(item.id)} aria-label="Excluir">
            Excluir
          </button>
        </>
      )}
    </div>
  )
}
