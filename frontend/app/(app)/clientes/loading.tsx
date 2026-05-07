import { SkeletonList } from '@/components/primitives/Skeleton'

export default function Loading() {
  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Clientes</h1>
          <p className="page-sub">Carregando…</p>
        </div>
      </div>
      <SkeletonList rows={6} cols={5} />
    </div>
  )
}
