import { SkeletonList } from '@/components/primitives/Skeleton'
import { PageShell } from '@/components/primitives/Layout'

export default function Loading() {
  return (
    <PageShell title="Notas e recibos" subtitle="Carregando..." maxWidth="max-w-7xl">
      <SkeletonList rows={5} cols={6} />
    </PageShell>
  )
}
