import { SkeletonList } from '@/components/primitives/Skeleton'

export default function Loading() {
  return (
    <div className="content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Chat</h1>
          <p className="page-sub">Carregando conversas…</p>
        </div>
      </div>
      <SkeletonList rows={6} cols={2} />
    </div>
  )
}
