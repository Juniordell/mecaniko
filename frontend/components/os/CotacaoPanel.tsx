'use client'

import { useState } from 'react'
import { getCotacao, pedirPeca } from '@/lib/api'
import { Spinner } from '@/components/primitives/Spinner'
import type { CotacaoResult } from '@/lib/types'

interface Props {
  osId: string
  onAdicionarItem: (item: {
    tipo: string
    descricao: string
    quantidade: number
    preco_unitario: string
  }) => void
}

export function CotacaoPanel({ osId, onAdicionarItem }: Props) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<CotacaoResult[]>([])
  const [pedidos, setPedidos] = useState<Set<string>>(new Set())

  const handleSearch = async () => {
    setLoading(true)
    try {
      const response = await getCotacao(osId, query)
      setResults(response.results)
    } finally {
      setLoading(false)
    }
  }

  const handlePedir = async (result: CotacaoResult) => {
    await pedirPeca(osId, {
      part_number: result.part_number,
      supplier_name: result.supplier_name,
      part_description: result.part_description,
      price: result.price,
    })
    setPedidos((prev) => new Set(prev).add(result.part_number))
  }

  return (
    <section className="space-y-3">
      <h2 role="heading" className="text-sm font-semibold text-offwhite/50 uppercase tracking-wide">
        Buscar Peça
      </h2>

      <div className="flex gap-2">
        <input
          type="text"
          className="flex-1 rounded bg-gunmetal/60 px-3 py-2 text-sm text-offwhite placeholder-offwhite/30 border border-white/10 focus:outline-none focus:border-yellow"
          placeholder="Ex: filtro de óleo"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          onClick={handleSearch}
          className="rounded bg-yellow px-4 py-2 text-sm font-semibold text-gunmetal hover:bg-yellow/90"
        >
          Buscar
        </button>
      </div>

      {loading && <Spinner size="sm" />}

      {results.length > 0 && (
        <ul className="space-y-2">
          {results.map((result) => (
            <li
              key={result.part_number}
              data-testid="cotacao-result-row"
              className="rounded-lg bg-gunmetal/60 px-4 py-3 text-sm space-y-1"
            >
              <p className="text-offwhite font-medium">{result.part_description}</p>
              <p className="text-offwhite/70">{result.supplier_name}</p>
              <p className="text-yellow">{result.price}</p>
              {pedidos.has(result.part_number) ? (
                <p className="text-green-400 text-xs">Pedido solicitado!</p>
              ) : (
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() =>
                      onAdicionarItem({
                        tipo: 'peca',
                        descricao: result.part_description,
                        quantidade: 1,
                        preco_unitario: result.price,
                      })
                    }
                    className="text-xs rounded border border-white/20 px-3 py-1 text-offwhite hover:bg-white/10"
                  >
                    Adicionar
                  </button>
                  <button
                    onClick={() => handlePedir(result)}
                    className="text-xs rounded border border-yellow/40 px-3 py-1 text-yellow hover:bg-yellow/10"
                  >
                    Pedir
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
