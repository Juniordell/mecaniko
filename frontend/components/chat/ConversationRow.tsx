import { Avatar, fmtDateBR } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import type { ChatInboxEntry } from '@/lib/api'

function timeSince(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'agora'
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`
  return fmtDateBR(iso, 'short')
}

export function ConversationRow({
  entry,
  active,
  kbFocused,
  id,
  onClick,
}: {
  entry: ChatInboxEntry
  active: boolean
  /** Virtual keyboard focus (aria-activedescendant target) — draws a ring. */
  kbFocused?: boolean
  id?: string
  onClick: () => void
}) {
  const outbound = entry.last_message_direction === 'outbound'
  const hasUnread = entry.unread_count > 0

  return (
    <button
      id={id}
      role="option"
      aria-selected={active}
      tabIndex={-1}
      onClick={onClick}
      className={
        'w-full text-left px-3 py-2.5 flex items-center gap-3 transition-colors border-l-2 ' +
        (active ? 'bg-surface-2 border-l-ink-12' : 'border-l-transparent hover:bg-surface-2') +
        (kbFocused ? ' ring-2 ring-accent ring-inset' : '')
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
          <span className="text-meta text-ink-7 shrink-0">{timeSince(entry.last_message_at)}</span>
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <span
            className={
              'flex items-center gap-1 text-caption truncate ' +
              (hasUnread ? 'text-ink-9 font-medium' : 'text-ink-7')
            }
          >
            {outbound && (
              <span className="shrink-0 text-ink-6" aria-label="Você:">
                <Icon name="check" size={12} aria-hidden />
              </span>
            )}
            <span className="truncate">{entry.last_message_body}</span>
          </span>
          {hasUnread && (
            <span className="bg-green text-white text-meta font-bold rounded-mk-pill px-1.5 min-w-[18px] text-center shrink-0">
              {entry.unread_count}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
