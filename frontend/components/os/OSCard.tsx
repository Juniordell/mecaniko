import Link from 'next/link'
import type { OrdemServico } from '@/lib/types'
import { StatusBadge } from './StatusBadge'

export function OSCard({ os }: { os: OrdemServico }) {
  return (
    <Link
      href={`/os/${os.id}`}
      className="block bg-gray-900 border border-gray-800 rounded-lg p-4 hover:border-gray-600 transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-sm text-gray-400">{os.numero}</span>
        <StatusBadge status={os.status} />
      </div>
      <div className="mt-2 text-sm text-gray-300 line-clamp-2">
        {os.descricao_estruturada ?? (
          <span className="text-gray-500 italic">Aguardando análise de IA…</span>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
        <span>{new Date(os.criado_em).toLocaleDateString('pt-BR')}</span>
        <span className="font-medium text-gray-300">
          R$ {Number(os.total).toFixed(2).replace('.', ',')}
        </span>
      </div>
    </Link>
  )
}
