import type { ItemOS } from '@/lib/types'

interface ItemRowProps {
  item: ItemOS
  onEdit: (item: ItemOS) => void
  onDelete: (id: string) => void
  editable: boolean
}

const fmtBRL = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

export function ItemRow({ item, onEdit, onDelete, editable }: ItemRowProps) {
  return (
    <div className="group flex items-center px-4 py-3 gap-2.5 hover:bg-surface-2 transition-colors">
      <span
        className={`shrink-0 text-meta font-bold uppercase tracking-wide px-2 py-0.5 rounded ${
          item.tipo === 'peca'
            ? 'bg-blue-soft text-blue'
            : 'bg-accent-soft text-accent-deep'
        }`}
      >
        {item.tipo === 'peca' ? 'Peça' : 'M.O.'}
      </span>

      <span className="flex-1 min-w-0 text-body text-ink-12 truncate">
        {item.descricao}
        {item.garantia_meses ? (
          <span className="ml-2 text-micro text-ink-7 font-normal">
            · garantia {item.garantia_meses}m
          </span>
        ) : null}
      </span>

      <span className="hidden sm:block text-micro text-ink-7 shrink-0 text-right">
        {item.quantidade}× {fmtBRL(Number(item.valor_unitario))}
      </span>

      <span className="font-mono text-body font-semibold text-ink-12 shrink-0 min-w-[90px] text-right">
        {fmtBRL(Number(item.valor_total))}
      </span>

      {editable && (
        <div className="shrink-0 flex gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(item)}
            className="h-control-sm px-2.5 text-micro font-medium text-ink-7 rounded-md hover:bg-surface hover:text-ink-12 border border-transparent hover:border-line transition-all"
          >
            Editar
          </button>
          <button
            onClick={() => onDelete(item.id)}
            aria-label="Excluir"
            className="h-control-sm w-7 text-sm text-ink-7 rounded-md hover:bg-red-soft hover:text-red border border-transparent hover:border-red-deep/20 transition-all flex items-center justify-center"
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
