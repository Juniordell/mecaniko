import type { ReactNode } from 'react'

export type IntegrationStatus = 'connected' | 'sandbox' | 'pending' | 'soon'

const STATUS_STYLES: Record<IntegrationStatus, { label: string; cls: string }> = {
  connected: { label: 'Conectado', cls: 'bg-green-soft text-green border-green/20' },
  sandbox: { label: 'Sandbox', cls: 'bg-accent-soft text-accent-deep border-accent/30' },
  pending: { label: 'Pendente', cls: 'bg-surface-2 text-ink-7 border-line' },
  soon: { label: 'Em breve', cls: 'bg-blue-soft text-blue border-blue/20' },
}

interface IntegrationCardProps {
  icon: ReactNode
  iconBg: string
  title: string
  subtitle?: string
  description: string
  status: IntegrationStatus
  detail?: ReactNode
  children?: ReactNode
}

export function IntegrationCard({
  icon,
  iconBg,
  title,
  subtitle,
  description,
  status,
  detail,
  children,
}: IntegrationCardProps) {
  const isMuted = status === 'soon'
  return (
    <div
      className={`bg-surface border border-line rounded-mk-lg p-4 ${
        isMuted ? 'opacity-70' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className="shrink-0 w-10 h-control-lg rounded-lg flex items-center justify-center text-white"
          style={{ background: iconBg }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-section font-semibold text-ink-12 leading-tight">{title}</p>
              {subtitle && (
                <p className="text-micro text-ink-7 mt-0.5">{subtitle}</p>
              )}
            </div>
            <span
              className={`shrink-0 text-meta font-semibold uppercase px-2 py-0.5 rounded-full border ${STATUS_STYLES[status].cls}`}
            >
              {STATUS_STYLES[status].label}
            </span>
          </div>
          <p className="text-caption text-ink-9 mt-2 leading-relaxed">{description}</p>
          {detail && <div className="mt-3">{detail}</div>}
          {children && (
            <div className="mt-3 pt-3 border-t border-line-soft flex items-center gap-2 flex-wrap">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
