import { SkeletonList } from '@/components/primitives/Skeleton'

export default function Loading() {
  return (
    <div className="content" style={{ maxWidth: 1280 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notas e recibos</h1>
          <p className="page-sub">Carregando…</p>
        </div>
      </div>
      <SkeletonList rows={5} cols={6} />
    </div>
  )
}
