'use client'

import type { ReactNode } from 'react'
import { PageShell } from './Layout'
import { SkeletonList } from './Skeleton'

interface CollectionShellProps {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  maxWidth?: string
  /** Metric strip / KPI row rendered directly under the header. */
  metrics?: ReactNode
  /** Control bar (tabs, search, filters). Rendered under the metrics. */
  toolbar?: ReactNode
  children: ReactNode
  className?: string
}

/**
 * One frame for every list page (clientes, estoque, agenda, caixa,
 * notas, pedidos) so the six stop reading as six independently-built
 * screens. Fixed rhythm: PageShell header → metrics → toolbar → content
 * (DataTable/board/grid passed as children). Pair its loading.tsx with
 * <CollectionSkeleton> using the SAME shape so first paint matches final
 * layout (the audit found 4 of 6 loading.tsx drifting from their pages).
 */
export function CollectionShell({
  title,
  subtitle,
  actions,
  maxWidth,
  metrics,
  toolbar,
  children,
  className = '',
}: CollectionShellProps) {
  return (
    <PageShell title={title} subtitle={subtitle} actions={actions} maxWidth={maxWidth} className={className}>
      {metrics && <div className="mb-4">{metrics}</div>}
      {toolbar}
      {children}
    </PageShell>
  )
}

interface CollectionSkeletonProps {
  /** Must match the page's PageShell maxWidth so width doesn't snap on load. */
  maxWidth?: string
  /** Reserve space for a metric strip (default from grid of `metricCount`). */
  metricCount?: number
  /** Reserve space for a tab bar. */
  hasTabs?: boolean
  /** Must match the real table's column count so tracks don't jump. */
  cols?: number
  rows?: number
}

/** Skeleton whose shape is driven by the same knobs as its page. */
export function CollectionSkeleton({
  maxWidth,
  metricCount = 0,
  hasTabs = false,
  cols = 5,
  rows = 6,
}: CollectionSkeletonProps) {
  return (
    <div className="content">
      <div className={maxWidth ? `${maxWidth} mx-auto` : ''}>
        <div className="page-header">
          <div className="min-w-0 space-y-2">
            <div className="mk-skel" style={{ height: 24, width: 200 }} />
            <div className="mk-skel" style={{ height: 14, width: 140 }} />
          </div>
        </div>
        {metricCount > 0 && (
          <div className="kpi-grid" style={{ marginBottom: 16 }}>
            {Array.from({ length: metricCount }).map((_, i) => (
              <div key={i} className="kpi">
                <div className="mk-skel" style={{ height: 12, width: '55%', marginBottom: 10 }} />
                <div className="mk-skel" style={{ height: 22, width: '70%' }} />
              </div>
            ))}
          </div>
        )}
        {hasTabs && (
          <div className="flex gap-2 mb-4">
            <div className="mk-skel" style={{ height: 30, width: 90 }} />
            <div className="mk-skel" style={{ height: 30, width: 90 }} />
          </div>
        )}
        <SkeletonList rows={rows} cols={cols} />
      </div>
    </div>
  )
}
