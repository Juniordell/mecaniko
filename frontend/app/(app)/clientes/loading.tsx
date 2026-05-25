import { SkeletonList } from '@/components/primitives/Skeleton'
import { PageShell } from '@/components/primitives/Layout'

export default function Loading() {
  return (
    <PageShell title="Clientes" subtitle="Carregando...">
      <SkeletonList rows={6} cols={5} />
    </PageShell>
  )
}
