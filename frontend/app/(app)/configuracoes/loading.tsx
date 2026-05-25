import { SkeletonForm } from '@/components/primitives/Skeleton'
import { PageShell } from '@/components/primitives/Layout'

export default function Loading() {
  return (
    <PageShell title="Configurações" subtitle="Carregando..." maxWidth="max-w-6xl">
      <div className="card p-5 md:p-7">
        <SkeletonForm rows={4} />
      </div>
    </PageShell>
  )
}
