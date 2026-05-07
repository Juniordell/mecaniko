interface KpiCardProps {
  label: string
  value: string
  trend?: string
  trendUp?: boolean
}

export function KpiCard({ label, value, trend, trendUp }: KpiCardProps) {
  return (
    <div className="bg-surface border border-line rounded-lg p-4 md:p-5">
      <div className="text-xs text-ink-7 mb-2">{label}</div>
      <div className="font-mono text-[22px] md:text-[24px] font-bold text-ink-12 tracking-tight leading-none">{value}</div>
      {trend !== undefined && (
        <div data-testid="kpi-trend" className={`mt-1.5 text-[11px] ${trendUp ? 'text-green' : 'text-ink-7'}`}>
          {trend}
        </div>
      )}
    </div>
  )
}
