import type { ReactNode } from 'react'
import type { ChatMessage } from '@/lib/api'
import { Icon, type IconName } from '@/components/primitives/Icon'

/**
 * Render the WhatsApp markup conventions the customer sees in their own app:
 * - `*bold*`  → <strong>
 * - http(s):// → clickable link
 *
 * Deliberately not using a markdown library — we control the source (our own
 * templates) and want a tiny, audit-friendly tokenizer with no dependencies.
 * Italic/strikethrough/monospace can be added the same way when a template
 * actually uses them.
 *
 * Bold uses WhatsApp's rule: `*X*` is bold when X is non-empty, doesn't start
 * or end with whitespace, and doesn't cross a newline. A lone `*` is kept as
 * literal text.
 */
const URL_RE = /(https?:\/\/[^\s]+)/g

function renderBoldSegment(text: string, baseKey: string): ReactNode[] {
  const parts = text.split('*')
  if (parts.length < 3) return [text]
  const out: ReactNode[] = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    const isOdd = i % 2 === 1
    const isLast = i === parts.length - 1
    const looksBold =
      isOdd &&
      !isLast &&
      part.length > 0 &&
      !part.includes('\n') &&
      part[0] !== ' ' &&
      part[part.length - 1] !== ' '
    if (looksBold) {
      out.push(<strong key={`${baseKey}-b${i}`}>{part}</strong>)
    } else if (isOdd) {
      // Unpaired or rejected — preserve the literal asterisk.
      out.push('*' + part)
    } else {
      out.push(part)
    }
  }
  return out
}

function renderMessageBody(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let key = 0
  for (const chunk of text.split(URL_RE)) {
    if (chunk.match(/^https?:\/\//)) {
      out.push(
        <a
          key={`u${key++}`}
          href={chunk}
          target="_blank"
          rel="noopener noreferrer"
          className="underline break-all"
        >
          {chunk}
        </a>,
      )
      continue
    }
    out.push(...renderBoldSegment(chunk, `t${key++}`))
  }
  return out
}

/**
 * Delivery receipt for an outbound message. SVG icons (via the Icon
 * primitive) replace the old text glyphs (✓✓/✓/⏱/⚠), with a pt-BR
 * screen-reader label and token-based color for read/failed applied via
 * a class (no inline style).
 */
function receipt(
  status: ChatMessage['status'],
): { name: IconName; label: string; className: string } | null {
  switch (status) {
    case 'read':
      return { name: 'check-check', label: 'Lida', className: 'text-[color:var(--chat-status-read)]' }
    case 'delivered':
      return { name: 'check-check', label: 'Entregue', className: '' }
    case 'sent':
      return { name: 'check', label: 'Enviada', className: '' }
    case 'queued':
      return { name: 'clock', label: 'Enviando', className: '' }
    case 'failed':
    case 'undelivered':
      return { name: 'alert-circle', label: 'Falhou', className: 'text-[color:var(--chat-status-failed)]' }
    default:
      return null
  }
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

interface MessageBubbleProps {
  m: ChatMessage
  /** False for all but the last message in a same-sender run — hides the
   *  time + receipt so a burst reads as one grouped thread. */
  showMeta?: boolean
  /** Retry a failed outbound send (optimistic bubbles + server failures). */
  onRetry?: () => void
}

export function MessageBubble({ m, showMeta = true, onRetry }: MessageBubbleProps) {
  const outbound = m.direction === 'outbound'
  const failed = m.status === 'failed' || m.status === 'undelivered'
  const rc = outbound ? receipt(m.status) : null

  return (
    <div className={'flex flex-col ' + (outbound ? 'items-end' : 'items-start')}>
      <div
        className={
          'max-w-[85%] rounded-mk-md px-3 py-2 shadow-mk-xs ' +
          (outbound
            ? 'bg-ink-12 text-white ' + (showMeta ? 'rounded-tr-sm' : '')
            : 'bg-surface border border-line text-ink-12 ' + (showMeta ? 'rounded-tl-sm' : ''))
        }
      >
        {m.template_name && (
          <div
            className={
              'text-meta uppercase mb-1 ' + (outbound ? 'text-white/60' : 'text-ink-7')
            }
          >
            via template
          </div>
        )}

        <div className="text-body whitespace-pre-wrap break-words">{renderMessageBody(m.body)}</div>

        {showMeta && (
          <div
            className={
              'flex items-center justify-end gap-1.5 mt-1 text-meta ' +
              (outbound ? 'text-white/60' : 'text-ink-7')
            }
          >
            <span>{fmtTime(m.sent_at)}</span>
            {rc && (
              <span className={'inline-flex items-center ' + rc.className} aria-label={rc.label}>
                <Icon name={rc.name} size={12} aria-hidden />
              </span>
            )}
          </div>
        )}
      </div>

      {outbound && failed && (
        <button
          type="button"
          onClick={onRetry}
          disabled={!onRetry}
          className="mt-1 inline-flex items-center gap-1 text-meta text-red hover:text-red-deep transition-colors disabled:no-underline"
        >
          <Icon name="alert-circle" size={12} aria-hidden />
          Não enviou{onRetry ? ' · toque para reenviar' : ''}
        </button>
      )}
    </div>
  )
}
