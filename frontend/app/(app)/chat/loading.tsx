import { SkeletonList } from '@/components/primitives/Skeleton'
import { PageShell } from '@/components/primitives/Layout'

export default function Loading() {
  return (
    <PageShell title="Chat" subtitle="Carregando conversas...">
      <SkeletonList rows={6} cols={2} />
    </PageShell>
  )
}
