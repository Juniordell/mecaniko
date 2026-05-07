import { SkeletonList } from '@/components/primitives/Skeleton'

export default function Loading() {
  return (
    <div className="content" style={{ maxWidth: 1080 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pedidos de peças</h1>
          <p className="page-sub">Carregando…</p>
        </div>
      </div>
      <SkeletonList rows={5} cols={3} />
    </div>
  )
}
