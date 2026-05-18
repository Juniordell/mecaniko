interface KpiCardProps {
  label: string
  value: string
  trend?: string
  trendUp?: boolean
}

export function KpiCard({ label, value, trend, trendUp }: KpiCardProps) {
  return (
    <div className="bg-surface border border-line rounded-mk-lg p-4 md:p-5 shadow-mk-xs">
      <div className="text-caption text-ink-7 mb-2">{label}</div>
      <div className="font-mono text-h1 md:text-h1 font-bold text-ink-12 leading-none">{value}</div>
      {trend !== undefined && (
        <div data-testid="kpi-trend" className={`mt-1.5 text-micro ${trendUp ? 'text-green' : 'text-ink-7'}`}>
          {trend}
        </div>
      )}
    </div>
  )
}
