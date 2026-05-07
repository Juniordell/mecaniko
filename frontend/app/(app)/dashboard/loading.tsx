import { SkeletonKpiGrid } from '@/components/primitives/Skeleton'

export default function Loading() {
  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Carregando…</p>
        </div>
      </div>
      <SkeletonKpiGrid />
    </div>
  )
}
