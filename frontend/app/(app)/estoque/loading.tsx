import { SkeletonList } from '@/components/primitives/Skeleton'
import { PageShell } from '@/components/primitives/Layout'

export default function Loading() {
  return (
    <PageShell title="Estoque" subtitle="Carregando..." maxWidth="max-w-6xl">
      <SkeletonList rows={5} cols={5} />
    </PageShell>
  )
}
