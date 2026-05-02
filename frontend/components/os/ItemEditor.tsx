'use client'

import { useState } from 'react'
import type { ItemOS } from '@/lib/types'
import { Button } from '@/components/primitives/Button'
import { Input } from '@/components/primitives/Input'

interface ItemEditorProps {
  items: ItemOS[]
  onChange: (items: ItemOS[]) => void
}

const _empty = (): Omit<ItemOS, 'id' | 'aprovado'> => ({
  descricao: '',
  tipo: 'mao_obra',
  quantidade: '1',
  valor_unitario: '0',
  valor_total: '0',
})

export function ItemEditor({ items, onChange }: ItemEditorProps) {
  const [draft, setDraft] = useState(_empty())

  const recalc = (d: typeof draft) => ({
    ...d,
    valor_total: (Number(d.quantidade) * Number(d.valor_unitario)).toFixed(2),
  })

  const add = () => {
    if (!draft.descricao.trim()) return
    const newItem: ItemOS = {
      ...recalc(draft),
      id: crypto.randomUUID(),
      aprovado: null,
    }
    onChange([...items, newItem])
    setDraft(_empty())
  }

  const remove = (id: string) => onChange(items.filter((i) => i.id !== id))

  const total = items.reduce((s, i) => s + Number(i.valor_total), 0)

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-2 text-sm bg-gray-900 rounded p-2">
          <span className="flex-1 text-gray-200">{item.descricao}</span>
          <span className="text-gray-400 w-16 text-right">
            R$ {Number(item.valor_total).toFixed(2).replace('.', ',')}
          </span>
          <button
            onClick={() => remove(item.id)}
            className="text-gray-600 hover:text-red-400 px-1"
          >
            ✕
          </button>
        </div>
      ))}

      <div className="grid grid-cols-2 gap-2">
        <Input
          placeholder="Descrição"
          value={draft.descricao}
          onChange={(e) => setDraft({ ...draft, descricao: e.target.value })}
          className="col-span-2"
        />
        <select
          value={draft.tipo}
          onChange={(e) => setDraft({ ...draft, tipo: e.target.value as ItemOS['tipo'] })}
          className="bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-sm text-gray-200"
        >
          <option value="mao_obra">Mão de obra</option>
          <option value="peca">Peça</option>
        </select>
        <Input
          type="number"
          min="0"
          placeholder="Qtd"
          value={draft.quantidade}
          onChange={(e) => setDraft(recalc({ ...draft, quantidade: e.target.value }))}
        />
        <Input
          type="number"
          min="0"
          placeholder="Valor unitário"
          value={draft.valor_unitario}
          onChange={(e) => setDraft(recalc({ ...draft, valor_unitario: e.target.value }))}
        />
        <Button variant="secondary" size="sm" onClick={add}>
          + Adicionar
        </Button>
      </div>

      {items.length > 0 && (
        <div className="text-right text-sm font-medium text-gray-200">
          Total: R$ {total.toFixed(2).replace('.', ',')}
        </div>
      )}
    </div>
  )
}
