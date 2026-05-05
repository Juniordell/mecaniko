'use client'

import { useState } from 'react'
import { getMecanicos, atribuirMecanico } from '@/lib/api'
import type { MecanicoResponse } from '@/lib/types'

interface Props {
  osId: string
  mecanicoId: string | null
  mecanicoNome: string | null
  onAtribuir: () => void
}

export function MecanicoSelect({ osId, mecanicoId, mecanicoNome, onAtribuir }: Props) {
  const [open, setOpen] = useState(false)
  const [mecanicos, setMecanicos] = useState<MecanicoResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleOpen = async () => {
    setError(null)
    setLoading(true)
    try {
      const lista = await getMecanicos()
      setMecanicos(lista)
      setOpen(true)
    } catch {
      setError('Erro ao carregar mecânicos.')
    } finally {
      setLoading(false)
    }
  }

  const handleSelect = async (mec: MecanicoResponse) => {
    setError(null)
    try {
      await atribuirMecanico(osId, mec.id)
      setOpen(false)
      onAtribuir()
    } catch {
      setError('Erro ao atribuir mecânico.')
    }
  }

  const handleRemover = async () => {
    setError(null)
    try {
      await atribuirMecanico(osId, null)
      setOpen(false)
      onAtribuir()
    } catch {
      setError('Erro ao remover mecânico.')
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <span className="text-[13px] text-gunmetal">
          {mecanicoNome ?? <span className="text-faint">Nenhum mecânico atribuído</span>}
        </span>
        <button
          onClick={open ? () => setOpen(false) : handleOpen}
          disabled={loading}
          className="h-7 px-3 border border-line bg-surface text-[12px] font-medium text-gunmetal rounded-md hover:border-gunmetal transition-colors disabled:opacity-50"
        >
          {loading ? '…' : open ? 'Fechar' : mecanicoId ? 'Trocar' : 'Atribuir'}
        </button>
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}

      {open && (
        <div className="rounded-lg border border-line bg-surface overflow-hidden">
          {mecanicos.length === 0 ? (
            <p className="px-4 py-3 text-[13px] text-mute">Nenhum mecânico cadastrado.</p>
          ) : (
            <ul className="divide-y divide-line-soft">
              {mecanicos.map((mec) => (
                <li key={mec.id}>
                  <button
                    onClick={() => handleSelect(mec)}
                    className="w-full text-left px-4 py-2.5 text-[13px] text-gunmetal hover:bg-surface-2 transition-colors flex items-center justify-between"
                  >
                    <span>{mec.nome}</span>
                    {mecanicoId === mec.id && (
                      <span className="text-[11px] text-mute font-medium">atual</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {mecanicoId !== null && (
            <div className="border-t border-line-soft">
              <button
                onClick={handleRemover}
                className="w-full text-left px-4 py-2.5 text-[13px] text-red hover:bg-red-50 transition-colors"
              >
                Remover mecânico
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
