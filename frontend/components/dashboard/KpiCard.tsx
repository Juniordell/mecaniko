interface KpiCardProps {
  label: string
  value: string
  trend?: string
}

export function KpiCard({ label, value, trend }: KpiCardProps) {
  return (
    <div className="bg-gunmetal rounded-lg p-4 space-y-1">
      <p className="text-xs text-offwhite/60 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-semibold text-offwhite">{value}</p>
      {trend !== undefined && (
        <p data-testid="kpi-trend" className="text-sm text-yellow">
          {trend}
        </p>
      )}
    </div>
  )
}
