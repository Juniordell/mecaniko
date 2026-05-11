import { fmtPhone } from '@/components/primitives/Design'
import type { ChatMessage } from '@/lib/api'

const STATUS_ICON = (status: ChatMessage['status']) => {
  if (status === 'read') return '✓✓ '  // double check (will color blue via wrapper)
  if (status === 'delivered') return '✓✓'
  if (status === 'sent') return '✓'
  if (status === 'queued') return '⏱'
  if (status === 'failed' || status === 'undelivered') return '⚠'
  return ''
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function MessageBubble({ m }: { m: ChatMessage }) {
  const outbound = m.direction === 'outbound'
  const failed = m.status === 'failed' || m.status === 'undelivered'

  return (
    <div className={'flex ' + (outbound ? 'justify-end' : 'justify-start')}>
      <div
        className={
          'max-w-[75%] rounded-mk-md px-3 py-2 shadow-mk-xs ' +
          (outbound
            ? 'bg-ink-12 text-white rounded-tr-sm'
            : 'bg-surface border border-line text-ink-12 rounded-tl-sm')
        }
      >
        {/* Optional badge: this message came from a template */}
        {m.template_name && (
          <div
            className={
              'text-meta uppercase tracking-wider mb-1 ' +
              (outbound ? 'text-white/60' : 'text-ink-7')
            }
          >
            via template
          </div>
        )}

        <div className="text-body whitespace-pre-wrap break-words">{m.body}</div>

        <div
          className={
            'flex items-center justify-end gap-1.5 mt-1 text-meta ' +
            (outbound ? 'text-white/60' : 'text-ink-7')
          }
        >
          <span>{fmtTime(m.sent_at)}</span>
          {outbound && (
            <span
              className="font-mono"
              style={{
                color:
                  m.status === 'read'
                    ? '#7BB3FF'   // azul claro pra ler em fundo escuro outbound
                    : failed
                    ? '#FCA5A5'   // vermelho claro pra falha
                    : 'inherit',
              }}
              aria-label={`status: ${m.status ?? '?'}`}
            >
              {STATUS_ICON(m.status)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
