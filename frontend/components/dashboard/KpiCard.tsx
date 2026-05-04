interface KpiCardProps {
  label: string
  value: string
  trend?: string
}

export function KpiCard({ label, value, trend }: KpiCardProps) {
  return (
    <div className="bg-white/5 rounded-lg p-3 space-y-1">
      <p className="text-xs text-offwhite/60 uppercase tracking-wide leading-tight">{label}</p>
      <p className="text-xl font-semibold text-offwhite truncate">{value}</p>
      {trend !== undefined && (
        <p data-testid="kpi-trend" className="text-xs text-yellow">
          {trend}
        </p>
      )}
    </div>
  )
}
