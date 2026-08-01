import { Skeleton } from '@/components/primitives/Skeleton'
import { PageShell } from '@/components/primitives/Layout'

export default function Loading() {
  // Agenda is a calendar grid, not a table — reserve a full-width block.
  // No maxWidth, matching the page (the old max-w-7xl caused a width snap).
  return (
    <PageShell title="Agenda" subtitle="Carregando…">
      <Skeleton height={520} rounded="lg" />
    </PageShell>
  )
}
