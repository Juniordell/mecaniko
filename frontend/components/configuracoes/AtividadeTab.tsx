'use client'

import { useEffect, useState } from 'react'
import { fmtDateBR } from '@/components/primitives/Design'
import { SkeletonTable } from '@/components/primitives/Skeleton'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import type { OficinaMeResponse } from '@/lib/api'

const SECTION_TITLE = 'text-section font-semibold text-ink-12'
const SECTION_SUB = 'text-caption text-ink-7 mt-0.5'

const ACTION_LABELS: Record<string, string> = {
  'os.created': 'OS criada',
  'os.started': 'OS iniciada',
  'os.completed': 'OS concluída',
  'os.paid': 'OS paga',
  'os.cancelled': 'OS cancelada',
  'os.status_changed': 'Status da OS alterado',
  'user.created': 'Usuário criado',
  'user.updated': 'Usuário alterado',
  'user.deleted': 'Usuário removido',
  'user.key_regenerated': 'Chave regenerada',
  'password.reset_requested': 'Solicitou redefinição de senha',
  'password.reset_used': 'Senha redefinida',
  'chat.message_sent': 'Mensagem enviada',
  'chat.template_sent': 'Template enviado',
  'membership.granted': 'Membro adicionado',
  'membership.revoked': 'Membro removido',
  'onboarding.dismissed': 'Onboarding fechado',
}

const fmtRelative = (iso: string): string => fmtDateBR(iso, 'relative')

export function AtividadeTab({ me }: { me: OficinaMeResponse }) {
  const [entries, setEntries] = useState<import('@/lib/api').AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('')
  const [nomeByEmail, setNomeByEmail] = useState<Record<string, string>>({})

  const isAdmin = me.user_role === 'admin'

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false)
      return
    }
    setLoading(true)
    import('@/lib/api')
      .then((m) =>
        Promise.all([
          m.listarAuditLog({ limit: 200, action_prefix: filter || undefined }),
          m.listarUsuarios().catch(() => []),
        ]),
      )
      .then(([log, users]) => {
        setEntries(log)
        const map: Record<string, string> = {}
        for (const u of users) {
          if (u.email && u.nome) map[u.email.toLowerCase()] = u.nome
        }
        setNomeByEmail(map)
      })
      .finally(() => setLoading(false))
  }, [isAdmin, filter])

  if (!isAdmin) {
    return (
      <div className="text-body text-ink-7">
        Apenas administradores podem visualizar a atividade da oficina.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <div className={SECTION_TITLE}>Atividade recente</div>
        <div className={SECTION_SUB}>
          Quem fez o quê, últimas {entries.length} ações.
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {[
          ['', 'Tudo'],
          ['os.', 'OS'],
          ['user.', 'Usuários'],
        ].map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={
              'h-control-sm px-3 text-caption rounded-full border transition-colors ' +
              (filter === k
                ? 'bg-ink-12 text-white border-ink-12'
                : 'bg-surface text-ink-9 border-line hover:bg-surface-2')
            }
          >
            {l}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonTable rows={4} cols={4} />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={EmptyIcon.activity}
          title="Nada por aqui ainda"
          description="As ações da equipe aparecem aqui assim que alguém criar, finalizar ou pagar uma OS."
          inline
        />
      ) : (
        <div className="border border-line rounded-md overflow-hidden">
          <table className="w-full text-body">
            <thead className="bg-surface-2 text-micro uppercase text-ink-7">
              <tr>
                <th className="text-left px-3 py-2 font-semibold">Quando</th>
                <th className="text-left px-3 py-2 font-semibold">Ator</th>
                <th className="text-left px-3 py-2 font-semibold">Ação</th>
                <th className="text-left px-3 py-2 font-semibold">Detalhe</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => {
                const meta = e.meta ?? {}
                const numero = (meta.numero as string | undefined) ?? null
                const detalhe = numero
                  ? `OS ${numero}`
                  : (meta.email as string | undefined) ??
                    e.target_id?.slice(0, 8) ??
                    ''
                return (
                  <tr key={e.id} className="border-t border-line-soft">
                    <td className="px-3 py-2 text-ink-7 whitespace-nowrap">
                      {fmtRelative(e.criado_em)}
                    </td>
                    <td className="px-3 py-2 text-ink-9">
                      {e.user_email ? (
                        <span title={e.user_email}>
                          {nomeByEmail[e.user_email.toLowerCase()] ?? e.user_email}
                        </span>
                      ) : (
                        <span className="text-ink-7">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-medium text-ink-12 whitespace-nowrap">
                      {ACTION_LABELS[e.action] ?? e.action}
                    </td>
                    <td className="px-3 py-2 text-ink-9">{detalhe}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
