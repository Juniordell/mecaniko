import { SkeletonForm } from '@/components/primitives/Skeleton'

export default function Loading() {
  return (
    <div className="content" style={{ maxWidth: 1080 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Configurações</h1>
          <p className="page-sub">Carregando…</p>
        </div>
      </div>
      <div className="card p-5 md:p-7">
        <SkeletonForm rows={4} />
      </div>
    </div>
  )
}
