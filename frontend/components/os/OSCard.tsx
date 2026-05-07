import Link from 'next/link'
import type { OrdemServico } from '@/lib/types'
import { StatusBadge } from '@/components/primitives/Design'

export function OSCard({ os }: { os: OrdemServico }) {
  return (
    <Link
      href={`/os/${os.id}`}
      className="block bg-surface border border-line rounded-lg p-4 hover:bg-bg transition-colors"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className="font-mono text-[13px] text-ink-12 font-medium">{os.numero}</span>
        <StatusBadge status={os.status} />
      </div>
      {(os.cliente_nome || os.veiculo_placa) && (
        <div className="text-[13px] text-ink-12 font-medium mb-1 truncate">
          {os.cliente_nome ?? '—'}
          {os.veiculo_placa && (
            <span className="text-ink-7 font-mono font-normal ml-2">{os.veiculo_placa}</span>
          )}
        </div>
      )}
      <div className="text-[13px] text-ink-9 line-clamp-2 mb-3">
        {os.descricao_estruturada ?? (
          <span className="text-ink-6 italic">Aguardando análise de IA…</span>
        )}
      </div>
      <div className="flex items-center justify-between text-xs text-ink-7">
        <span>{new Date(os.criado_em).toLocaleDateString('pt-BR')}</span>
        <span className="font-mono font-semibold text-ink-12">
          R$ {Number(os.total).toFixed(2).replace('.', ',')}
        </span>
      </div>
    </Link>
  )
}
