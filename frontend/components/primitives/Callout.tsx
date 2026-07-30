'use client'

import type { ReactNode } from 'react'
import type { Tone } from './tone'
import { Icon, type IconName } from './Icon'

const TONE_ICON: Record<Tone, IconName> = {
  neutral: 'info',
  info: 'info',
  success: 'check-circle',
  warn: 'alert-triangle',
  danger: 'alert-circle',
}

interface CalloutProps {
  tone?: Tone
  /** Optional bold first line. */
  title?: ReactNode
  children: ReactNode
  className?: string
  /**
   * Set when the callout appears in response to a user action so screen
   * readers announce it (danger/warn → role="alert", else "status").
   * Leave unset for static page content.
   */
  live?: boolean
}

/**
 * Page-level banner (`.mk-callout` in globals.css). Replaces the
 * stretched-`.tag` banner hack (/notas) and ad-hoc tinted divs.
 * Field-level feedback stays `<FormAlert>`; this is for page/section
 * context.
 */
export function Callout({ tone = 'info', title, children, className = '', live }: CalloutProps) {
  const role = live ? (tone === 'danger' || tone === 'warn' ? 'alert' : 'status') : undefined
  return (
    <div className={`mk-callout mk-callout--${tone} ${className}`.trim()} role={role}>
      <span className="mk-callout__icon" aria-hidden="true">
        <Icon name={TONE_ICON[tone]} size={16} />
      </span>
      <div className="mk-callout__body">
        {title && <p className="mk-callout__title">{title}</p>}
        {children}
      </div>
    </div>
  )
}
