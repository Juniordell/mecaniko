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
    valor_unitario: string
  }) => void
}

export function CotacaoPanel({ osId, onAdicionarItem }: Props) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<CotacaoResult[]>([])
  const [pedidos, setPedidos] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async () => {
    if (!query.trim()) return
    setLoading(true)
    setError(null)
    try {
      const response = await getCotacao(osId, query)
      setResults(response.results)
      if (response.results.length === 0) setError('Nenhum resultado encontrado.')
    } catch {
      setError('Erro ao buscar cotação. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const handlePedir = async (result: CotacaoResult) => {
    try {
      await pedirPeca(osId, {
        part_number: result.part_number,
        supplier_name: result.supplier_name,
        part_description: result.part_description,
        price: result.price,
      })
      setPedidos((prev) => new Set(prev).add(result.part_number))
    } catch {
      setError('Erro ao solicitar peça.')
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-[11px] font-semibold text-mute uppercase tracking-wider">Buscar Peça</h2>

      <div className="flex gap-2">
        <input
          type="text"
          className="flex-1 h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal placeholder:text-faint focus:outline-none focus:border-gunmetal focus:ring-[3px] focus:ring-gunmetal/6 transition-all"
          placeholder="Ex: filtro de óleo"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button
          onClick={handleSearch}
          disabled={loading}
          className="h-[38px] px-4 border border-line bg-surface text-[13px] font-medium text-gunmetal rounded-md hover:border-gunmetal transition-colors disabled:opacity-50"
        >
          {loading ? <Spinner size="sm" /> : 'Buscar'}
        </button>
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}

      {results.length > 0 && (
        <ul className="space-y-2">
          {results.map((result) => (
            <li
              key={result.part_number}
              data-testid="cotacao-result-row"
              className="rounded-lg bg-surface-2 border border-line-soft px-4 py-3 text-sm space-y-1"
            >
              <p className="text-gunmetal font-medium">{result.part_description}</p>
              <p className="text-mute text-[12px]">{result.supplier_name}</p>
              <p className="text-[13px] font-mono font-semibold text-gunmetal">{result.price}</p>
              {pedidos.has(result.part_number) ? (
                <p className="text-green text-xs">Pedido solicitado!</p>
              ) : (
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() =>
                      onAdicionarItem({
                        tipo: 'peca',
                        descricao: result.part_description,
                        quantidade: 1,
                        valor_unitario: result.price,
                      })
                    }
                    className="text-xs rounded-md border border-line bg-surface px-3 py-1.5 text-gunmetal hover:border-gunmetal transition-colors"
                  >
                    Adicionar ao orçamento
                  </button>
                  <button
                    onClick={() => handlePedir(result)}
                    className="text-xs rounded-md border border-line px-3 py-1.5 text-mute hover:border-gunmetal hover:text-gunmetal transition-colors"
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
