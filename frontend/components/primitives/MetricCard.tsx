'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { Sparkline } from './Design'

interface Delta {
  /** Rendered text, e.g. "+12%" or "3 a mais que ontem". */
  value: ReactNode
  direction?: 'up' | 'down' | 'flat'
}

interface MetricCardProps {
  /** "What is this?" */
  label: ReactNode
  value: ReactNode
  /** "Compared to what?" */
  delta?: Delta
  /** Tiny trend chart. Empty/absent → no chart. */
  spark?: number[]
  sparkColor?: string
  /** "Where did the number come from?" — period/source/updated-at. */
  source?: ReactNode
  /** "What can I do next?" — makes the whole card a link. */
  href?: string
  onClick?: () => void
  /** Accessible name when the card is interactive (defaults to label). */
  ariaLabel?: string
  className?: string
}

/**
 * Phase 1 primitive (design rewrite 2026-05-16). A trustworthy KPI tile
 * over the existing `.kpi` CSS. Per the audit, a metric should answer:
 * what is this · compared to what · where from · what next. `label`,
 * `delta`, `source`, and `href` map to those four.
 *
 * Replaces the raw-hex KPI config objects + color-only deltas on the
 * dashboard.
 */
export function MetricCard({
  label,
  value,
  delta,
  spark,
  sparkColor = 'currentColor',
  source,
  href,
  onClick,
  ariaLabel,
  className = '',
}: MetricCardProps) {
  const body = (
    <>
      <div className="kpi__label">{label}</div>
      <div className="kpi__value">{value}</div>
      {delta && (
        <div
          className={
            'kpi__delta' +
            (delta.direction === 'up'
              ? ' kpi__delta--up'
              : delta.direction === 'down'
                ? ' kpi__delta--down'
                : '')
          }
        >
          {/* Direction is conveyed by text, never color alone (WCAG 1.4.1). */}
          {delta.direction === 'up' && <span aria-hidden="true">↑</span>}
          {delta.direction === 'down' && <span aria-hidden="true">↓</span>}
          {delta.value}
        </div>
      )}
      {source && <div className="kpi__source">{source}</div>}
      {spark && spark.length > 0 && (
        <div className="kpi__chart" aria-hidden="true">
          <Sparkline values={spark} color={sparkColor} />
        </div>
      )}
    </>
  )

  const cls = `kpi ${href || onClick ? 'kpi--link' : ''} ${className}`.trim()
  const name =
    ariaLabel ?? (typeof label === 'string' ? label : undefined)

  if (href) {
    return (
      <Link href={href} className={cls} aria-label={name}>
        {body}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" className={cls} onClick={onClick} aria-label={name}>
        {body}
      </button>
    )
  }
  return <div className={cls}>{body}</div>
}
