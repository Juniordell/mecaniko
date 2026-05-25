import { Skeleton } from '@/components/primitives/Skeleton'
import { PageShell } from '@/components/primitives/Layout'

export default function Loading() {
  return (
    <PageShell title="Agenda" subtitle="Carregando..." maxWidth="max-w-7xl">
      <Skeleton height={520} rounded="lg" />
    </PageShell>
  )
}
