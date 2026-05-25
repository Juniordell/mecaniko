'use client'

interface SkeletonProps {
  className?: string
  height?: number | string
  width?: number | string
  rounded?: 'sm' | 'md' | 'lg' | 'pill'
}

export function Skeleton({ className = '', height, width, rounded }: SkeletonProps) {
  const style: React.CSSProperties = {}
  if (height !== undefined) style.height = height
  if (width !== undefined) style.width = width
  if (rounded) style.borderRadius = `var(--r-${rounded})`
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

/** Section header (title + sub) — paired with Skeleton blocks below. */
export function SkeletonSectionHeader({ withCta = true }: { withCta?: boolean } = {}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 16,
      }}
    >
      <div style={{ flex: 1 }}>
        <Skeleton height={14} width={140} />
        <div style={{ height: 6 }} />
        <Skeleton height={11} width={220} />
      </div>
      {withCta && <Skeleton height={32} width={120} rounded="md" />}
    </div>
  )
}

/** Settings forms (Oficina, Conta, Fiscal). 4 input rows. */
export function SkeletonForm({ rows = 4 }: { rows?: number } = {}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <SkeletonSectionHeader withCta={false} />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Skeleton height={11} width={90} />
          <Skeleton height={36} rounded="md" />
        </div>
      ))}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          paddingTop: 12,
          borderTop: '1px solid var(--line-soft)',
        }}
      >
        <Skeleton height={36} width={140} rounded="md" />
      </div>
    </div>
  )
}

/** Equipe / Mecânicos — header + repeating name rows. */
export function SkeletonEquipe({ rows = 3 }: { rows?: number } = {}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <SkeletonSectionHeader />
      <div>
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            style={{
              padding: '14px 0',
              borderBottom: '1px solid var(--line-soft)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <Skeleton height={32} width={32} rounded="pill" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <Skeleton height={13} width="35%" />
              <div style={{ height: 6 }} />
              <Skeleton height={11} width="55%" />
            </div>
            <Skeleton height={20} width={56} rounded="pill" />
            <Skeleton height={26} width={64} rounded="md" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Settings table — Usuários, Atividade. */
export function SkeletonTable({ rows = 4, cols = 5 }: { rows?: number; cols?: number } = {}) {
  return (
    <div
      style={{
        border: '1px solid var(--line)',
        borderRadius: 'var(--r-lg)',
        overflow: 'hidden',
        background: 'var(--surface)',
      }}
    >
      <div
        style={{
          background: 'var(--surface-2)',
          padding: '10px 14px',
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 12,
        }}
      >
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} height={10} width={i === cols - 1 ? '50%' : '70%'} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          style={{
            padding: '14px',
            borderTop: '1px solid var(--line-soft)',
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap: 12,
            alignItems: 'center',
          }}
        >
          {Array.from({ length: cols }).map((__, j) => (
            <Skeleton key={j} height={12} width={j === 0 ? '70%' : j === cols - 1 ? '40%' : '85%'} />
          ))}
        </div>
      ))}
    </div>
  )
}

/** Integration cards stack. */
export function SkeletonIntegrations({ count = 3 }: { count?: number } = {}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SkeletonSectionHeader withCta={false} />
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--r-lg)',
            padding: 16,
            display: 'flex',
            gap: 12,
          }}
        >
          <Skeleton height={40} width={40} rounded="md" />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <Skeleton height={14} width={140} />
              <Skeleton height={20} width={70} rounded="pill" />
            </div>
            <div style={{ height: 8 }} />
            <Skeleton height={11} width="80%" />
            <div style={{ height: 4 }} />
            <Skeleton height={11} width="55%" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Cliente detail header plus two content sections. */
export function SkeletonProfileDetail() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Skeleton height={48} width={48} rounded="pill" />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Skeleton height={20} width="60%" />
          <div style={{ height: 8 }} />
          <Skeleton height={12} width="40%" />
        </div>
      </div>
      <Skeleton height={120} rounded="lg" />
      <Skeleton height={180} rounded="lg" />
    </div>
  )
}

/** Compact rows for command palettes and notification popovers. */
export function SkeletonPanelRows({ rows = 3 }: { rows?: number } = {}) {
  return (
    <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Skeleton height={28} width={28} rounded="pill" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <Skeleton height={12} width={i % 2 === 0 ? '70%' : '56%'} />
            <div style={{ height: 6 }} />
            <Skeleton height={10} width={i % 2 === 0 ? '44%' : '62%'} />
          </div>
          <Skeleton height={18} width={36} rounded="pill" />
        </div>
      ))}
    </div>
  )
}

/** Chat inbox rows with avatar and message preview. */
export function SkeletonChatInbox({ rows = 7 }: { rows?: number } = {}) {
  return (
    <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Skeleton height={36} width={36} rounded="pill" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <Skeleton height={13} width={i % 2 === 0 ? '66%' : '50%'} />
            <div style={{ height: 7 }} />
            <Skeleton height={11} width={i % 2 === 0 ? '86%' : '70%'} />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Chat thread header, message bubbles, and composer. */
export function SkeletonChatThread() {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div
        style={{
          borderBottom: '1px solid var(--line)',
          background: 'var(--surface)',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <Skeleton height={36} width={36} rounded="pill" />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Skeleton height={13} width={150} />
          <div style={{ height: 7 }} />
          <Skeleton height={10} width={120} />
        </div>
        <Skeleton height={24} width={112} rounded="sm" />
      </div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          padding: 16,
          background: 'var(--bg)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <Skeleton height={20} width={72} rounded="pill" className="mx-auto" />
        <Skeleton height={44} width="68%" rounded="lg" />
        <Skeleton height={58} width="76%" rounded="lg" className="ml-auto" />
        <Skeleton height={36} width="54%" rounded="lg" />
        <Skeleton height={64} width="72%" rounded="lg" className="ml-auto" />
      </div>
      <div
        style={{
          borderTop: '1px solid var(--line)',
          background: 'var(--surface)',
          padding: 12,
          display: 'flex',
          gap: 10,
          alignItems: 'center',
        }}
      >
        <Skeleton height={36} rounded="md" />
        <Skeleton height={36} width={72} rounded="md" />
      </div>
    </div>
  )
}

/** OS detail page — header, badges, two columns. */
export function SkeletonOSDetail() {
  return (
    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
        <div style={{ flex: 1 }}>
          <Skeleton height={11} width={80} />
          <div style={{ height: 8 }} />
          <Skeleton height={20} width="40%" />
          <div style={{ height: 6 }} />
          <Skeleton height={11} width="55%" />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Skeleton height={32} width={90} rounded="md" />
          <Skeleton height={32} width={110} rounded="md" />
        </div>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.4fr 1fr',
          gap: 16,
        }}
      >
        <div className="card" style={{ padding: 18 }}>
          <Skeleton height={13} width={140} />
          <div style={{ height: 14 }} />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--line-soft)' }}>
              <Skeleton height={12} />
              <Skeleton height={12} width={60} />
              <Skeleton height={12} width={80} />
            </div>
          ))}
        </div>
        <div className="card" style={{ padding: 18 }}>
          <Skeleton height={13} width={120} />
          <div style={{ height: 14 }} />
          <Skeleton height={12} width="80%" />
          <div style={{ height: 8 }} />
          <Skeleton height={12} width="60%" />
          <div style={{ height: 8 }} />
          <Skeleton height={12} width="70%" />
        </div>
      </div>
    </div>
  )
}
