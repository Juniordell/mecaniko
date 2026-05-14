import type { ReactNode } from 'react'
import type { ChatMessage } from '@/lib/api'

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

        <div className="text-body whitespace-pre-wrap break-words">{renderMessageBody(m.body)}</div>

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
