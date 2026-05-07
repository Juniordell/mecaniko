import { Skeleton } from '@/components/primitives/Skeleton'

export default function Loading() {
  return (
    <div className="content" style={{ maxWidth: 1280 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Agenda</h1>
          <p className="page-sub">Carregando…</p>
        </div>
      </div>
      <Skeleton height={520} rounded="lg" />
    </div>
  )
}
