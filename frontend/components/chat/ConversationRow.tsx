import { Avatar, fmtPhone } from '@/components/primitives/Design'
import type { ChatInboxEntry } from '@/lib/api'

function timeSince(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'agora'
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

export function ConversationRow({
  entry,
  active,
  onClick,
}: {
  entry: ChatInboxEntry
  active: boolean
  onClick: () => void
}) {
  const preview =
    entry.last_message_direction === 'outbound' ? `Você: ${entry.last_message_body}` : entry.last_message_body
  const hasUnread = entry.unread_count > 0

  return (
    <button
      onClick={onClick}
      className={
        'w-full text-left px-3 py-2.5 flex items-center gap-3 transition-colors ' +
        'border-l-2 ' +
        (active
          ? 'bg-surface-2 border-l-ink-12'
          : 'border-l-transparent hover:bg-surface-2')
      }
    >
      <Avatar name={entry.cliente_nome} size="md" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span
            className={
              'text-body truncate ' +
              (hasUnread ? 'font-semibold text-ink-12' : 'font-medium text-ink-12')
            }
          >
            {entry.cliente_nome}
          </span>
          <span className="text-meta text-ink-7 shrink-0">
            {timeSince(entry.last_message_at)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <span
            className={
              'text-caption truncate ' +
              (hasUnread ? 'text-ink-9 font-medium' : 'text-ink-7')
            }
          >
            {preview}
          </span>
          {hasUnread && (
            <span className="bg-accent text-ink-12 text-meta font-bold rounded-mk-pill px-1.5 min-w-[18px] text-center shrink-0">
              {entry.unread_count}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
