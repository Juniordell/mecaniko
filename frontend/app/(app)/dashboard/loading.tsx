import { SkeletonKpiGrid } from '@/components/primitives/Skeleton'
import { PageShell } from '@/components/primitives/Layout'

export default function Loading() {
  return (
    <PageShell title="Dashboard" subtitle="Carregando...">
      <SkeletonKpiGrid />
    </PageShell>
  )
}
