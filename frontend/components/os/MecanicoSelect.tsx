'use client'

import { useState } from 'react'
import { getMecanicos, atribuirMecanico } from '@/lib/api'
import { FormAlert } from '@/components/primitives/Form'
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
        <span className="text-body text-ink-12">
          {mecanicoNome ?? <span className="text-ink-7">Nenhum mecânico atribuído</span>}
        </span>
        <button
          onClick={open ? () => setOpen(false) : handleOpen}
          disabled={loading}
          className="h-control-sm px-3 border border-line bg-surface text-caption font-medium text-ink-12 rounded-md hover:border-ink-12 transition-colors disabled:opacity-50"
        >
          {loading ? '…' : open ? 'Fechar' : mecanicoId ? 'Trocar' : 'Atribuir'}
        </button>
      </div>

      {error && <FormAlert tone="danger">{error}</FormAlert>}

      {open && (
        <div className="rounded-lg border border-line bg-surface overflow-hidden">
          {mecanicos.length === 0 ? (
            <p className="px-4 py-3 text-body text-ink-7">Nenhum mecânico cadastrado.</p>
          ) : (
            <ul className="divide-y divide-line-soft">
              {mecanicos.map((mec) => (
                <li key={mec.id}>
                  <button
                    onClick={() => handleSelect(mec)}
                    className="w-full text-left px-4 py-2.5 text-body text-ink-12 hover:bg-surface-2 transition-colors flex items-center justify-between"
                  >
                    <span>{mec.nome}</span>
                    {mecanicoId === mec.id && (
                      <span className="text-micro text-ink-7 font-medium">atual</span>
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
                className="w-full text-left px-4 py-2.5 text-body text-red hover:bg-red-soft transition-colors"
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
