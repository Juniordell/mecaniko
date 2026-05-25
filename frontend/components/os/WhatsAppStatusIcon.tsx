import type { WhatsAppStatus } from '@/lib/types'

interface Props {
  status: WhatsAppStatus | null | undefined
  /** When the last status update happened. Shown as a tooltip. */
  at?: string | null
  /** size in px (default 14). */
  size?: number
  className?: string
}

const LABELS: Record<WhatsAppStatus, string> = {
  queued: 'Enviando…',
  sent: 'Enviado (aguardando entrega)',
  delivered: 'Entregue ao celular do cliente',
  read: 'Lida pelo cliente',
  failed: 'Falha no envio',
  undelivered: 'Não entregue',
}

/**
 * Mirrors WhatsApp's native delivery indicators:
 *   queued        ⏱  (clock — gray)
 *   sent          ✓   (single check — gray)
 *   delivered     ✓✓  (double check — gray)
 *   read          ✓✓  (double check — blue)
 *   failed        ⚠   (warning — red)
 *   undelivered   ⚠   (warning — red)
 *
 * Stays as a small inline icon — meant to be tucked into card footers
 * next to the OS number. Tooltip carries the human label and the timestamp.
 */
export function WhatsAppStatusIcon({ status, at, size = 14, className = '' }: Props) {
  if (!status) return null

  const tooltip = at
    ? `${LABELS[status]} · ${new Date(at).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })}`
    : LABELS[status]

  // Color: blue for read; red for fail/undelivered; muted gray otherwise.
  const color =
    status === 'read'
      ? 'var(--blue)'
      : status === 'failed' || status === 'undelivered'
      ? 'var(--red)'
      : 'var(--ink-7)'

  return (
    <span
      className={'inline-flex items-center ' + className}
      title={tooltip}
      aria-label={tooltip}
      style={{ color }}
    >
      {status === 'queued' && (
        <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.3" />
          <path d="M7 4v3l2 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      )}
      {status === 'sent' && (
        <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
          <path
            d="M3 7.5l2.5 2.5L11 4.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {(status === 'delivered' || status === 'read') && (
        <svg width={size + 4} height={size} viewBox="0 0 18 14" fill="none">
          {/* trailing check */}
          <path
            d="M2 7.5l2.5 2.5L10 4.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* leading check */}
          <path
            d="M7 7.5l2.5 2.5L15 4.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {(status === 'failed' || status === 'undelivered') && (
        <svg width={size} height={size} viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.3" />
          <path d="M7 4v3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="7" cy="9.8" r="0.8" fill="currentColor" />
        </svg>
      )}
    </span>
  )
}
