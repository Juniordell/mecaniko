'use client'

interface SkeletonProps {
  className?: string
  height?: number | string
  width?: number | string
}

export function Skeleton({ className = '', height, width }: SkeletonProps) {
  const style: React.CSSProperties = {}
  if (height !== undefined) style.height = height
  if (width !== undefined) style.width = width
  return (
    <div
      aria-hidden
      className={`mk-skel ${className}`.trim()}
      style={style}
    />
  )
}

export function SkeletonRow({ cols = 4 }: { cols?: number }) {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '12px 18px' }}>
      {Array.from({ length: cols }).map((_, i) => (
        <Skeleton key={i} height={14} width={i === 0 ? 80 : `${100 / cols}%`} />
      ))}
    </div>
  )
}

export function SkeletonList({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="card" style={{ padding: 0 }}>
      <SkeletonRow cols={cols} />
      <div style={{ borderTop: '1px solid var(--line-soft)' }} />
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} cols={cols} />
      ))}
    </div>
  )
}

export function SkeletonKpiGrid() {
  return (
    <div className="kpi-grid" style={{ marginBottom: 16 }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="kpi">
          <Skeleton height={11} width={90} />
          <div style={{ height: 6 }} />
          <Skeleton height={26} width={120} />
          <div style={{ height: 8 }} />
          <Skeleton height={11} width={70} />
        </div>
      ))}
    </div>
  )
}

export function SkeletonBoard() {
  return (
    <div className="board">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="column">
          <div className="column__head">
            <Skeleton height={8} width={8} className="rounded-full" />
            <Skeleton height={12} width={100} />
          </div>
          <div className="column__body">
            {Array.from({ length: 3 }).map((__, j) => (
              <div
                key={j}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--line)',
                  borderRadius: 'var(--r-md)',
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <Skeleton height={11} width={60} />
                <Skeleton height={14} />
                <Skeleton height={11} width="70%" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
