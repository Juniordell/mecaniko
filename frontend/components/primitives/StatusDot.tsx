'use client'

import type { ReactNode } from 'react'
import type { OSStatus } from '@/lib/types'

export type DotTone =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warn'
  | 'danger'
  | 'progress'
  | 'violet'
  | 'orange'

interface StatusDotProps {
  tone: DotTone
  children: ReactNode
  /** Hide the text visually but keep it for screen readers (dense rows). */
  srOnlyLabel?: boolean
  className?: string
}

/**
 * Phase 1 primitive (design rewrite 2026-05-16). A colored dot + a text
 * label. The dot is `aria-hidden`; the label is the real signal, so
 * status is never conveyed by color alone (WCAG 1.4.1). Replaces the
 * raw-hex `dot: '#…'` config + color-only dots on /pedidos and the
 * dashboard pipeline.
 */
export function StatusDot({
  tone,
  children,
  srOnlyLabel,
  className = '',
}: StatusDotProps) {
  return (
    <span className={`mk-dot ${className}`.trim()}>
      <span className={`mk-dot__dot mk-dot--${tone}`} aria-hidden="true" />
      <span className={srOnlyLabel ? 'sr-only' : 'mk-dot__label'}>{children}</span>
    </span>
  )
}

/** Canonical OS-status → dot tone + label, mirroring the StatusBadge map. */
export const OS_STATUS_DOT: Record<OSStatus, { tone: DotTone; label: string }> = {
  rascunho: { tone: 'neutral', label: 'Rascunho' },
  aguardando_aprovacao: { tone: 'warn', label: 'Aguardando aprovação' },
  aprovada: { tone: 'progress', label: 'Aprovada' },
  em_andamento: { tone: 'progress', label: 'Em andamento' },
  concluida: { tone: 'success', label: 'Concluída' },
  pago: { tone: 'success', label: 'Pago' },
  cancelada: { tone: 'danger', label: 'Cancelada' },
}
