'use client'

import { useState } from 'react'
import { getMecanicos, atribuirMecanico } from '@/lib/api'
import type { MecanicoResponse } from '@/lib/types'

interface Props {
  osId: string
  mecanicoId: string | null
  mecanicoNome: string | null
  onAtribuir: (mecanicoId: string | null) => void
}

export function MecanicoSelect({ osId, mecanicoId, mecanicoNome, onAtribuir }: Props) {
  const [open, setOpen] = useState(false)
  const [mecanicos, setMecanicos] = useState<MecanicoResponse[]>([])

  const handleAtribuir = async () => {
    const lista = await getMecanicos()
    setMecanicos(lista)
    setOpen(true)
  }

  const handleSelect = async (mec: MecanicoResponse) => {
    await atribuirMecanico(osId, mec.id)
    setOpen(false)
    onAtribuir(mec.id)
  }

  const handleRemover = async () => {
    await atribuirMecanico(osId, null)
    setOpen(false)
    onAtribuir(null)
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <span className="text-sm text-offwhite">
          {mecanicoNome ?? 'Sem mecânico'}
        </span>
        <button
          onClick={handleAtribuir}
          className="rounded bg-gunmetal/60 border border-white/10 px-3 py-1 text-xs text-offwhite hover:bg-white/10"
        >
          Atribuir
        </button>
      </div>

      {open && (
        <ul className="rounded-lg bg-gunmetal/80 border border-white/10 divide-y divide-white/5">
          {mecanicos.map((mec) => (
            <li key={mec.id}>
              <button
                onClick={() => handleSelect(mec)}
                className="w-full text-left px-4 py-2 text-sm text-offwhite hover:bg-white/10"
              >
                {mec.nome}
              </button>
            </li>
          ))}
          {mecanicoId !== null && (
            <li>
              <button
                onClick={handleRemover}
                className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-white/10"
              >
                Remover
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
